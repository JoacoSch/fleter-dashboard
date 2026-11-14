"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Radio, FileDown, Repeat, MapPin } from "lucide-react";
import { apiPyme } from "@/lib/api-pyme";
import { useOrganizacion } from "@/hooks/useOrganizacion";
import { formatARS, fmtDate, fmtTime, formatDuracion, fmtPrecio } from "@/lib/utils";
import { ESTADO_LABEL, ESTADO_LABEL_ACTIVO, ESTADOS_TERMINALES, esFinalizado, esEnCurso, esProximo } from "@/lib/estados";
import {
  ordenarParadas,
  separarDireccion,
  formatKm,
  fmtDiaLargo,
  fmtHora24,
  formatHoras,
  formatDiferencia, tonoDiferencia,
  formatMin,
  PUNTUALIDAD_LABEL,
} from "@/lib/viajes";
import { etiquetaTipoVehiculo } from "@/lib/vehiculos";
import MapaRuta from "@/components/MapaRuta";
import ContactoConductor from "@/components/ContactoConductor";
import { esDesgloseV2, type CausaCancelacion, type Chofer, type ViajePyme } from "@/lib/types-pyme";
import { CERRADO_POR_LABEL, cargaDeclarada, textoParadaDeclarada, textoServicio } from "@/lib/precio-v2";
import Aviso from "@/components/Aviso";
import Select from "@/components/Select";
import DesglosePrecio from "@/components/DesglosePrecio";
import PrecioPagadoCard from "@/components/PrecioPagadoCard";

const CAUSA_LABEL: Record<CausaCancelacion, string> = {
  CHOFER: "Lo canceló el chofer",
  ORGANIZACION: "Lo cancelaste desde tu PyME",
  ADMIN: "Lo canceló Fleter",
  DESVINCULACION: "Se desvinculó al chofer",
};

const ORIGEN_LABEL: Record<string, string> = {
  CLIENTE: "Tu PyME",
  CONDUCTOR: "El chofer",
  ADMIN: "Fleter",
  SISTEMA: "Automático",
};

/** El 409 de carrera pide recargar, no reintentar. */
const esCarrera = (e: unknown) => (e as { status?: number })?.status === 409;

function initials(nombre: string, apellido: string): string {
  return `${nombre[0] ?? ""}${apellido[0] ?? ""}`.toUpperCase();
}

type Panel = null | "reasignar" | "cancelar" | "finalizar";

export default function ViajeDetallePage() {
  const params = useParams();
  const router = useRouter();
  const idViaje = Number(params.id);
  const { id: orgId } = useOrganizacion();

  const [viaje, setViaje] = useState<ViajePyme | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [kmRuta, setKmRuta] = useState<number | null>(null);
  const [remitoLoading, setRemitoLoading] = useState(false);
  const [accionError, setAccionError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [choferes, setChoferes] = useState<Chofer[]>([]);
  const [nuevoChofer, setNuevoChofer] = useState<number | "">("");
  const [motivo, setMotivo] = useState("");
  const [enviando, setEnviando] = useState(false);

  // `vencido` del backend es la fuente de verdad: se lee siempre del GET.
  useEffect(() => {
    if (orgId == null) return;
    apiPyme
      .viaje(orgId, idViaje)
      .then(setViaje)
      .catch((e) => setError(e instanceof Error ? e.message : "Error al cargar el viaje"))
      .finally(() => setLoading(false));
  }, [orgId, idViaje]);

  async function recargar() {
    if (orgId == null) return;
    try {
      setViaje(await apiPyme.viaje(orgId, idViaje));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al cargar el viaje");
    }
  }

  /** Corre una acción de la PyME. Ante el 409 de carrera recarga y avisa; no reintenta. */
  async function accion(fn: () => Promise<unknown>, ok: string) {
    setEnviando(true);
    setAccionError(null);
    setAviso(null);
    try {
      await fn();
      setPanel(null);
      setAviso(ok);
    } catch (e) {
      setAccionError(
        esCarrera(e)
          ? "El viaje cambió de estado mientras lo modificabas. Ya lo recargamos: revisalo y probá de nuevo."
          : e instanceof Error
            ? e.message
            : "No se pudo completar la acción"
      );
    } finally {
      await recargar();
      setEnviando(false);
    }
  }

  async function abrirReasignar() {
    setPanel("reasignar");
    setAccionError(null);
    if (orgId != null && choferes.length === 0) {
      try {
        setChoferes(await apiPyme.choferes(orgId));
      } catch (e) {
        setAccionError(e instanceof Error ? e.message : "No se pudieron cargar los choferes");
      }
    }
  }

  async function abrirRemito() {
    if (orgId == null) return;
    setRemitoLoading(true);
    setAccionError(null);
    try {
      const { remito_url } = await apiPyme.remito(orgId, idViaje);
      window.open(remito_url, "_blank", "noopener,noreferrer");
    } catch (e) {
      setAccionError(e instanceof Error ? e.message : "No se pudo obtener el remito");
    } finally {
      setRemitoLoading(false);
    }
  }

  const volver = (
    <button className="btn btn--ghost back-link" onClick={() => router.back()} type="button">
      <ArrowLeft size={14} /> Volver
    </button>
  );

  if (loading) {
    return (
      <div>
        {volver}
        <div className="vd__top">
          <div className="vd__map mapa-ruta--loading" />
          <div className="card skeleton" />
        </div>
      </div>
    );
  }

  if (error || !viaje) {
    return (
      <div>
        {volver}
        <Aviso>{error ?? "Viaje no encontrado."}</Aviso>
      </div>
    );
  }

  const paradas = ordenarParadas(viaje.paradas.map((p) => ({ ...p, direccion: p.direccion ?? "Sin dirección" })));
  const origen = paradas[0];
  const destino = paradas.length > 1 ? paradas[paradas.length - 1] : null;
  const intermedias = Math.max(0, paradas.length - 2);
  const entregadas = paradas.filter((p) => p.estado === "ENTREGADO").length;

  const fecha = viaje.fecha_programada;
  const precioDiff =
    viaje.precio_real != null && viaje.precio_estimado != null ? viaje.precio_real - viaje.precio_estimado : null;
  const overTime =
    viaje.duracion_real != null && viaje.duracion_estimada != null && viaje.duracion_real > viaje.duracion_estimada;
  // Paso 3: la distancia planificada la informa el backend; la del mapa queda para viajes viejos.
  const kmBackend = viaje.estimado?.distancia_km ?? null;
  const kmPlan = kmBackend ?? kmRuta;
  const conTiempos = paradas.some((p) => p.llegada_estimada != null);
  const conductor = viaje.conductor;
  const modificable = viaje.estado === "ASIGNADO" || viaje.estado === "CONFIRMADO";
  const cancelable = !ESTADOS_TERMINALES.includes(viaje.estado);
  // Tarea 5: la PyME finaliza si el chofer llegó a la última y pasó la hora prevista o el GPS vio la salida.
  const cierre = viaje.cierre ?? null;
  const finalizable = esEnCurso(viaje.estado) && !!cierre?.cierre_manual_habilitado;
  const desgloseEstimado = esDesgloseV2(viaje.precio_estimado_desglose) ? viaje.precio_estimado_desglose : null;
  const desgloseMedido = esDesgloseV2(viaje.precio_medido_desglose) ? viaje.precio_medido_desglose : null;
  const hayRango = viaje.precio_estimado_min != null && viaje.precio_estimado_max != null;

  return (
    <div>
      {volver}

      <div className="vd">
        <div className="vd__top">
          <div className="vd__map">
            <MapaRuta paradas={paradas} ruta={viaje.ruta_planeada} onDistancia={setKmRuta} />
          </div>

          <div className="card vd__summary">
            <div className="vd__tags">
              <span className={`status ${viaje.estado}`}>{ESTADO_LABEL[viaje.estado] ?? viaje.estado}</span>
              {esProximo(viaje.estado) && <span className="badge-proximo">Próximo</span>}
              {viaje.vencido && <span className="badge-vencido">Vencido</span>}
              <span className={`zone-tag ${viaje.zona}`}>{viaje.zona}</span>
              {viaje.id_serie != null && (
                <Link href={`/series/${viaje.id_serie}`} className="badge-serie" title="Este viaje es parte de una serie">
                  <Repeat size={11} /> Serie #{viaje.id_serie}
                </Link>
              )}
              <span className="trip-row__id">VJ-{viaje.id_viaje}</span>
            </div>
            <p className="vd__when">{fmtDiaLargo(fecha)} · {fmtHora24(fecha)} h</p>
            <p className="note">{ESTADO_LABEL_ACTIVO[viaje.estado]}</p>

            <div className="route-stops route-stops--grande">
              {origen && (
                <div className="route-stop">
                  <div className="route-stop__calle">{separarDireccion(origen.direccion).calle}</div>
                  <div className="route-stop__loc">{separarDireccion(origen.direccion).localidad || "Origen"}</div>
                </div>
              )}
              {intermedias > 0 && <div className="route-stops__extra">+ {intermedias} parada{intermedias !== 1 ? "s" : ""} intermedia{intermedias !== 1 ? "s" : ""}</div>}
              {destino && (
                <div className="route-stop route-stop--dest">
                  <div className="route-stop__calle">{separarDireccion(destino.direccion).calle}</div>
                  <div className="route-stop__loc">{separarDireccion(destino.direccion).localidad || "Destino"}</div>
                </div>
              )}
            </div>

            {viaje.precio_estimado != null && (
              <div className="vd__price-block">
                <p className="vd__price-label">{viaje.precio_real != null ? "Precio final" : "Precio estimado"}</p>
                <p className="vd__price">
                  <sup>$</sup>{fmtPrecio(viaje.precio_real ?? viaje.precio_estimado)}
                </p>
                <p className="vd__price-hint">
                  {viaje.precio_real != null
                    ? precioDiff
                      ? `Estimado ${formatARS(viaje.precio_estimado)} · ${precioDiff > 0 ? "+" : ""}${formatARS(precioDiff)} al cierre`
                      : "Igual al estimado"
                    : hayRango
                      ? `Entre ${formatARS(viaje.precio_estimado_min!)} y ${formatARS(viaje.precio_estimado_max!)} · el final se fija al cerrar`
                      : "El precio final se fija al cerrar el viaje"}
                </p>
              </div>
            )}

            <div className="cluster vd__actions">
              {esEnCurso(viaje.estado) && (
                <Link href={`/viaje-activo?id=${viaje.id_viaje}`} className="btn btn--primary">
                  <Radio size={14} /> Seguir en vivo
                </Link>
              )}
              {modificable && (
                <>
                  <Link href={`/viajes/${viaje.id_viaje}/editar`} className="btn">Editar</Link>
                  <button type="button" className="btn" onClick={abrirReasignar}>Reasignar</button>
                </>
              )}
              {finalizable && (
                <button type="button" className="btn btn--primary" onClick={() => { setPanel("finalizar"); setAccionError(null); }}>
                  Finalizar viaje
                </button>
              )}
              {cancelable && (
                <button type="button" className="btn btn--danger" onClick={() => { setPanel("cancelar"); setAccionError(null); }}>
                  Cancelar viaje
                </button>
              )}
              {esFinalizado(viaje.estado) && (
                <button type="button" className="btn" onClick={abrirRemito} disabled={remitoLoading}>
                  <FileDown size={14} /> {remitoLoading ? "Abriendo remito..." : "Remito PDF"}
                </button>
              )}
            </div>

            {viaje.estado === "CONFIRMADO" && (
              <Aviso tipo="warn">Si editás o reasignás un viaje confirmado, el chofer tiene que volver a confirmarlo.</Aviso>
            )}

            {esEnCurso(viaje.estado) && cierre && !finalizable && (
              <p className="note">
                {cierre.cierre_manual_desde
                  ? `Si el chofer no toca «Salir», vas a poder finalizarlo desde las ${fmtHora24(cierre.cierre_manual_desde)} h.`
                  : "Si el chofer no toca «Salir» en la última parada, vas a poder finalizarlo cuando llegue ahí."}
                {cierre.cierre_automatico_en ? ` Si nadie lo cierra, se cierra solo a las ${fmtHora24(cierre.cierre_automatico_en)} h.` : ""}
              </p>
            )}

            {panel === "finalizar" && (
              <div className="stack stack--tight">
                <Aviso tipo="warn">
                  {cierre?.motivo_habilitacion === "GPS" && cierre.salida_detectada
                    ? `El GPS detectó que el chofer salió de la última parada a las ${fmtHora24(cierre.salida_detectada)} h: el precio se corta ahí.`
                    : "El chofer no tocó «Salir». El viaje se cierra y el precio se corta en la hora prevista de fin; el tiempo en la última parada queda sin medir."}
                </Aviso>
                <div className="cluster">
                  <button
                    type="button"
                    className="btn btn--primary"
                    disabled={enviando}
                    onClick={() => accion(() => apiPyme.finalizarViaje(orgId!, idViaje), "Viaje finalizado")}
                  >
                    {enviando ? "Finalizando..." : "Confirmar y finalizar"}
                  </button>
                  <button type="button" className="btn btn--ghost" onClick={() => setPanel(null)}>Volver</button>
                </div>
              </div>
            )}

            {panel === "reasignar" && (
              <div className="stack stack--tight">
                <label className="metric__label" htmlFor="nuevo-chofer">Nuevo chofer</label>
                <Select
                  id="nuevo-chofer"
                  value={nuevoChofer}
                  onChange={setNuevoChofer}
                  placeholder="Elegí un chofer…"
                  opciones={choferes
                    .filter((c) => c.id_conductor !== viaje.id_conductor)
                    .map((c) => ({ value: c.id_conductor, label: `${c.nombre} ${c.apellido}` }))}
                />
                <div className="cluster">
                  <button
                    type="button"
                    className="btn btn--primary"
                    disabled={enviando || nuevoChofer === ""}
                    onClick={() => accion(() => apiPyme.reasignarViaje(orgId!, idViaje, Number(nuevoChofer)), "Viaje reasignado")}
                  >
                    {enviando ? "Reasignando..." : "Reasignar"}
                  </button>
                  <button type="button" className="btn btn--ghost" onClick={() => setPanel(null)}>Cerrar</button>
                </div>
              </div>
            )}

            {panel === "cancelar" && (
              <div className="stack stack--tight">
                <label className="metric__label" htmlFor="motivo">Motivo (opcional)</label>
                <textarea id="motivo" className="input" rows={2} maxLength={300} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
                {esEnCurso(viaje.estado) && (
                  <Aviso tipo="warn">El viaje está en curso: al cancelarlo se corta el seguimiento.</Aviso>
                )}
                <div className="cluster">
                  <button
                    type="button"
                    className="btn btn--danger"
                    disabled={enviando}
                    onClick={() => accion(() => apiPyme.cancelarViaje(orgId!, idViaje, motivo.trim() || undefined), "Viaje cancelado")}
                  >
                    {enviando ? "Cancelando..." : "Confirmar cancelación"}
                  </button>
                  <button type="button" className="btn btn--ghost" onClick={() => setPanel(null)}>Volver</button>
                </div>
              </div>
            )}

            {aviso && <p className="note">{aviso}</p>}
            {accionError && <Aviso>{accionError}</Aviso>}
          </div>
        </div>

        {viaje.estado === "CANCELADO" && (
          <Aviso tipo="warn">
            {viaje.causa_cancelacion ? CAUSA_LABEL[viaje.causa_cancelacion] : "Viaje cancelado"}
            {viaje.motivo_cancelacion ? ` · ${viaje.motivo_cancelacion}` : ""}
          </Aviso>
        )}
        {viaje.estado === "FINALIZADO" && viaje.cerrado_por && viaje.cerrado_por !== "CHOFER" && (
          <Aviso tipo="warn">
            {CERRADO_POR_LABEL[viaje.cerrado_por]}
            {cierre?.incompleto ? ": el chofer no llegó a todas las paradas." : "."}
            {viaje.real?.peon_completo === false ? " Hay paradas sin tiempo de carga o descarga medido." : ""}
          </Aviso>
        )}
        {viaje.estado === "RECHAZADO" && (
          <Aviso tipo="warn">El chofer rechazó el viaje. Podés crear uno nuevo y asignarlo a otro chofer.</Aviso>
        )}
        {viaje.estado === "VENCIDO" && (
          <Aviso tipo="warn">Se cerró la ventana de inicio sin que el viaje arrancara.</Aviso>
        )}

        <div className="stat-grid">
          <div className="stat">
            <p className="stat__label">Duración estimada</p>
            <p className={`stat__value${viaje.duracion_estimada == null ? " stat__value--muted" : ""}`}>{formatDuracion(viaje.duracion_estimada)}</p>
            {viaje.estimado && (
              <p className="stat__hint">Manejo {formatHoras(viaje.estimado.manejo_horas)} · peón {formatHoras(viaje.estimado.peon_horas)}</p>
            )}
          </div>
          <div className="stat">
            <p className="stat__label">Duración real</p>
            <p className={`stat__value${viaje.duracion_real == null ? " stat__value--muted" : overTime ? " stat__value--err" : ""}`}>
              {formatDuracion(viaje.duracion_real)}
            </p>
            {viaje.real ? (
              <p className="stat__hint">Manejo {formatHoras(viaje.real.manejo_horas)} · peón {formatHoras(viaje.real.peon_horas)}</p>
            ) : (
              viaje.duracion_real == null && <p className="stat__hint">Al cerrar el viaje</p>
            )}
          </div>
          <div className="stat">
            <p className="stat__label">Km del recorrido</p>
            <p className={`stat__value${kmPlan == null ? " stat__value--muted" : ""}`}>{formatKm(kmPlan)}</p>
            <p className="stat__hint">
              {kmBackend != null
                ? viaje.real?.distancia_km != null
                  ? `Planificados · ${formatKm(viaje.real.distancia_km)} recorridos por GPS`
                  : "Planificados"
                : "Medidos sobre la ruta del mapa"}
            </p>
          </div>
          <div className="stat">
            <p className="stat__label">Programado</p>
            <p className="stat__value">{fmtHora24(viaje.fecha_programada)}</p>
            <p className="stat__hint">
              {viaje.vencido ? "Pasó su hora y no arrancó" : fmtDate(viaje.fecha_programada)}
            </p>
          </div>
          <div className="stat">
            <p className="stat__label">Inicio real</p>
            <p className={`stat__value${!viaje.fecha_inicio ? " stat__value--muted" : ""}`}>{viaje.fecha_inicio ? fmtHora24(viaje.fecha_inicio) : "—"}</p>
            {!viaje.fecha_inicio && <p className="stat__hint">Todavía no arrancó</p>}
          </div>
          <div className="stat">
            <p className="stat__label">Puntualidad</p>
            <p className={`stat__value${!viaje.puntualidad_inicio ? " stat__value--muted" : viaje.puntualidad_inicio === "A_TIEMPO" ? " stat__value--ok" : " stat__value--err"}`}>
              {viaje.puntualidad_inicio ? PUNTUALIDAD_LABEL[viaje.puntualidad_inicio] : "—"}
            </p>
            {!viaje.puntualidad_inicio && <p className="stat__hint">Se mide al iniciar el viaje</p>}
          </div>
          <div className="stat">
            <p className="stat__label">Paradas entregadas</p>
            <p className="stat__value">{entregadas}<span className="muted">/{paradas.length}</span></p>
          </div>
        </div>

        <div className="vd__grid">
          <div className="vd__col">
            <div className="card">
              <p className="card-title">Recorrido y paradas</p>
              <p className="card-sub">{paradas.length} parada{paradas.length !== 1 ? "s" : ""} · se confirman por GPS al llegar</p>
              <div className="timeline">
                {paradas.map((p) => {
                  const done = p.estado === "ENTREGADO";
                  const enParada = p.llegada_real != null && p.salida_real == null;
                  const { calle, localidad } = separarDireccion(p.direccion);
                  const situacion = p.no_visitada
                    ? "No visitada"
                    : enParada
                      ? p.salida_detectada ? "Salió (detectado por GPS)" : "En la parada"
                      : p.salida_real ? "Completada" : done ? "Entregada" : "Pendiente";
                  const declarado = textoParadaDeclarada(p);
                  return (
                    <div className="tl-item" key={p.orden}>
                      <div className="tl-marker">
                        <span className={`tl-marker__dot${done ? " done" : ""}`} />
                        <span className="tl-marker__line" />
                      </div>
                      <div className="tl-body">
                        {p.lugar && (
                          <span className={`tl-lugar${p.lugar.activo ? "" : " tl-lugar--borrado"}`}>
                            <MapPin size={11} /> {p.lugar.nombre}{p.lugar.activo ? "" : " (borrado)"}
                          </span>
                        )}
                        <strong>{p.orden}. {calle}</strong>
                        <span>{localidad ? `${localidad} · ` : ""}{situacion}{declarado ? ` · ${declarado}` : ""}</span>
                      </div>
                      <div className="tl-time">
                        {p.llegada_real
                          ? `${fmtHora24(p.llegada_real)} h`
                          : p.fecha_entrega
                            ? `${fmtHora24(p.fecha_entrega)} h`
                            : p.llegada_estimada
                              ? `~${fmtHora24(p.llegada_estimada)} h`
                              : "—"}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {conTiempos && (
              <div className="card">
                <p className="card-title">Estimado vs real</p>
                <p className="card-sub">
                  Por parada: llegada, peón (carga o descarga) y manejo del tramo que llega. Los reales aparecen a medida que el chofer avanza.
                </p>
                <div className="admin-table tiempos-table">
                  <div className="admin-table__row admin-table__row--head tiempos-table__row">
                    <span>Parada</span>
                    <span>Llegada</span>
                    <span>Peón</span>
                    <span>Manejo</span>
                    <span>Diferencia</span>
                  </div>
                  {paradas.map((p) => (
                    <div key={p.orden} className="admin-table__row tiempos-table__row">
                      <span className="admin-table__strong">{p.orden}. {p.lugar?.nombre ?? separarDireccion(p.direccion).calle}</span>
                      <span>
                        {p.llegada_estimada ? fmtHora24(p.llegada_estimada) : "—"}
                        <span className="tiempos-table__real">{p.llegada_real ? fmtHora24(p.llegada_real) : "—"}</span>
                      </span>
                      <span>
                        {formatMin(p.peon_estimado_min)}
                        <span className="tiempos-table__real">{formatMin(p.peon_real_min)}</span>
                      </span>
                      <span>
                        {p.manejo_estimado_min == null && p.orden === 1 ? "—" : formatMin(p.manejo_estimado_min)}
                        <span className="tiempos-table__real">{formatMin(p.manejo_real_min)}</span>
                      </span>
                      <span>
                        <DiferenciaPill min={p.diferencia_min} />
                      </span>
                    </div>
                  ))}
                  {viaje.estimado && (
                    <div className="admin-table__row tiempos-table__row tiempos-table__total">
                      <span>
                        <span className="admin-table__strong">Total · {formatHoras(viaje.estimado.total_horas)} · {formatKm(viaje.estimado.distancia_km)}</span>
                        <span className="tiempos-table__real">
                          {viaje.real ? `${formatHoras(viaje.real.total_horas)} · ${formatKm(viaje.real.distancia_km)}` : "—"}
                        </span>
                      </span>
                      <span />
                      <span>{formatHoras(viaje.estimado.peon_horas)}<span className="tiempos-table__real">{viaje.real ? formatHoras(viaje.real.peon_horas) : "—"}</span></span>
                      <span>{formatHoras(viaje.estimado.manejo_horas)}<span className="tiempos-table__real">{viaje.real ? formatHoras(viaje.real.manejo_horas) : "—"}</span></span>
                      <span />
                    </div>
                  )}
                </div>
                <p className="note" style={{ marginTop: 8 }}>Arriba lo estimado, abajo lo real. Rojo: llegó tarde · amarillo: llegó temprano. Cuanto más intenso, mayor el desvío.</p>
              </div>
            )}

            <div className="card">
              <p className="card-title">Carga</p>
              <p className="card-sub">Lo que se pidió al crear el viaje</p>
              <div className="kv-grid">
                <div className="kv">
                  <span>Motivo</span>
                  <strong className={viaje.motivo ? "kv__texto" : undefined}>{viaje.motivo || "—"}</strong>
                </div>
                <div className="kv">
                  <span>Servicio</span>
                  <strong>{textoServicio(viaje) ?? "—"}</strong>
                </div>
                {cargaDeclarada(viaje).map(([k, v]) => (
                  <div className="kv" key={k}><span>{k}</span><strong>{v}</strong></div>
                ))}
                <div className="kv">
                  <span>Indicaciones</span>
                  <strong className={viaje.descripcion ? "kv__texto" : undefined}>{viaje.descripcion || "—"}</strong>
                </div>
                <div className="kv">
                  <span>Pedido por</span>
                  <strong>{viaje.creador ? `${viaje.creador.nombre} ${viaje.creador.apellido}` : "—"}</strong>
                </div>
              </div>
            </div>

            <div className="card">
              <p className="card-title">Historial de estados</p>
              <p className="card-sub">Cada cambio, con quién lo hizo</p>
              <div className="timeline">
                {viaje.historial_estados.map((h) => (
                  <div className="tl-item" key={h.id_historial}>
                    <div className="tl-marker">
                      <span className="tl-marker__dot done" />
                      <span className="tl-marker__line" />
                    </div>
                    <div className="tl-body">
                      <strong>{ESTADO_LABEL[h.estado] ?? h.estado}</strong>
                      <span>{ORIGEN_LABEL[h.origen] ?? h.origen}</span>
                    </div>
                    <div className="tl-time">{fmtDate(h.fecha)} · {fmtTime(h.fecha)}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="vd__col">
            <div className="card">
              <p className="card-title">Chofer</p>
              {conductor ? (
                <>
                  <div className="driver-card mb-12">
                    <div className="driver-avatar">{initials(conductor.nombre, conductor.apellido)}</div>
                    <div className="driver-info">
                      <strong>{conductor.nombre} {conductor.apellido}</strong>
                      <span>{viaje.estado === "ASIGNADO" ? "Pendiente de confirmar" : "Chofer de tu PyME"}</span>
                    </div>
                  </div>
                  <ContactoConductor telefono={conductor.telefono} />
                </>
              ) : (
                <div className="empty empty--sm">Sin chofer asignado</div>
              )}
            </div>

            <div className="card">
              <p className="card-title">Vehículo</p>
              {viaje.vehiculo ? (
                <div className="kv-grid">
                  <div className="kv"><span>Patente</span><strong className="patente">{viaje.vehiculo.patente}</strong></div>
                  <div className="kv"><span>Tipo</span><strong>{etiquetaTipoVehiculo(viaje.vehiculo.tipo_vehiculo)}</strong></div>
                  <div className="kv"><span>Modelo</span><strong>{viaje.vehiculo.marca} {viaje.vehiculo.modelo}</strong></div>
                  <div className="kv"><span>Año · color</span><strong>{[viaje.vehiculo.anio, viaje.vehiculo.color].filter(Boolean).join(" · ") || "—"}</strong></div>
                </div>
              ) : (
                <div className="empty empty--inline">Lo elige el chofer al confirmar el viaje</div>
              )}
            </div>

            {viaje.precio_estimado != null && (
              <div className="card">
                <p className="card-title">Resumen de cobro</p>
                <div className="billing-rows">
                  <div className="billing-row">
                    <div>
                      <div className="billing-row__label">Precio estimado</div>
                      <div className="billing-row__sub">
                        {hayRango && viaje.precio_real == null
                          ? `Rango ${formatARS(viaje.precio_estimado_min!)} – ${formatARS(viaje.precio_estimado_max!)}`
                          : "Al momento de asignar"}
                      </div>
                    </div>
                    <span className="billing-row__amount">{formatARS(viaje.precio_estimado)}</span>
                  </div>
                  {viaje.precio_real != null && (
                    <div className="billing-row">
                      <div>
                        <div className="billing-row__label">Precio final</div>
                        <div className="billing-row__sub">Al cierre del viaje</div>
                      </div>
                      <span className="billing-row__amount">{formatARS(viaje.precio_real)}</span>
                    </div>
                  )}
                  {precioDiff != null && precioDiff !== 0 && (
                    <div className="billing-row">
                      <div>
                        <div className="billing-row__label">Diferencia</div>
                        <div className="billing-row__sub">{precioDiff > 0 ? "Ajuste por encima" : "Ajuste a favor"}</div>
                      </div>
                      <span className={`billing-row__amount ${precioDiff > 0 ? "billing-row__amount--up" : "billing-row__amount--down"}`}>
                        {precioDiff > 0 ? "+" : ""}{formatARS(precioDiff)}
                      </span>
                    </div>
                  )}
                </div>
                {(desgloseMedido ?? desgloseEstimado) && (
                  <details className="form-details" style={{ marginTop: 12 }}>
                    <summary>{desgloseMedido ? "Cómo se calculó el precio final" : "Cómo se calcula el estimado"}</summary>
                    <div style={{ marginTop: 8 }}>
                      <DesglosePrecio d={(desgloseMedido ?? desgloseEstimado)!} conTotal={!desgloseMedido} />
                    </div>
                  </details>
                )}
              </div>
            )}

            {esFinalizado(viaje.estado) && orgId != null && <PrecioPagadoCard orgId={orgId} idViaje={viaje.id_viaje} />}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Diferencia entre la llegada real y la estimada. Rojo = tarde, amarillo =
 * temprano; el color se intensifica con el desvío (tope en 30 min).
 */
function DiferenciaPill({ min }: { min: number | null | undefined }) {
  const { tono, intensidad } = tonoDiferencia(min);
  if (min == null) return <span className="admin-table__muted">—</span>;
  if (!tono) return <span className="tiempos-dif">{formatDiferencia(min)}</span>;
  // Entre 12 % y 60 % de mezcla: aun con 1 min de desvío se ve el color.
  const pct = Math.round(12 + intensidad * 48);
  const base = tono === "tarde" ? "var(--err)" : "var(--warn)";
  return (
    <span
      className={`tiempos-dif tiempos-dif--${tono}`}
      style={{ background: `color-mix(in srgb, ${base} ${pct}%, var(--surface))`, color: intensidad > 0.6 ? "var(--ink)" : undefined }}
      title={tono === "tarde" ? "Llegó tarde" : "Llegó temprano"}
    >
      {formatDiferencia(min)}
    </span>
  );
}

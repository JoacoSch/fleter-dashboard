"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Radio, FileDown } from "lucide-react";
import { apiPyme } from "@/lib/api-pyme";
import { useOrganizacion } from "@/hooks/useOrganizacion";
import { formatARS, fmtDate, fmtTime, formatDuracion } from "@/lib/utils";
import { ESTADO_LABEL, ESTADO_LABEL_ACTIVO, ESTADOS_TERMINALES, esFinalizado, esEnCurso, esProximo } from "@/lib/estados";
import { ordenarParadas, separarDireccion, formatKm, fmtDiaLargo, fmtHora24, PUNTUALIDAD_LABEL } from "@/lib/viajes";
import { etiquetaTipoVehiculo, etiquetaCondicion } from "@/lib/vehiculos";
import MapaRuta from "@/components/MapaRuta";
import ContactoConductor from "@/components/ContactoConductor";
import type { CausaCancelacion, Chofer, ViajePyme } from "@/lib/types-pyme";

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

type Panel = null | "reasignar" | "cancelar";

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
        <div className="error-banner">{error ?? "Viaje no encontrado."}</div>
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
  const conductor = viaje.conductor;
  const modificable = viaje.estado === "ASIGNADO" || viaje.estado === "CONFIRMADO";
  const cancelable = !ESTADOS_TERMINALES.includes(viaje.estado);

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
                  <sup>$</sup>{(viaje.precio_real ?? viaje.precio_estimado).toLocaleString("es-AR")}
                </p>
                <p className="vd__price-hint">
                  {viaje.precio_real != null
                    ? precioDiff
                      ? `Estimado ${formatARS(viaje.precio_estimado)} · ${precioDiff > 0 ? "+" : ""}${formatARS(precioDiff)} al cierre`
                      : "Igual al estimado"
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
              <p className="note note--warn">Si editás o reasignás un viaje confirmado, el chofer tiene que volver a confirmarlo.</p>
            )}

            {panel === "reasignar" && (
              <div className="stack stack--tight">
                <label className="metric__label" htmlFor="nuevo-chofer">Nuevo chofer</label>
                <select id="nuevo-chofer" className="input" value={nuevoChofer} onChange={(e) => setNuevoChofer(e.target.value === "" ? "" : Number(e.target.value))}>
                  <option value="">Elegí un chofer…</option>
                  {choferes.filter((c) => c.id_conductor !== viaje.id_conductor).map((c) => (
                    <option key={c.id_conductor} value={c.id_conductor}>{c.nombre} {c.apellido}</option>
                  ))}
                </select>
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
                  <p className="note note--warn">El viaje está en curso: al cancelarlo se corta el seguimiento.</p>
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
            {accionError && <p className="error-text">{accionError}</p>}
          </div>
        </div>

        {viaje.estado === "CANCELADO" && (
          <p className="note note--warn">
            {viaje.causa_cancelacion ? CAUSA_LABEL[viaje.causa_cancelacion] : "Viaje cancelado"}
            {viaje.motivo_cancelacion ? ` · ${viaje.motivo_cancelacion}` : ""}
          </p>
        )}
        {viaje.estado === "RECHAZADO" && (
          <p className="note note--warn">El chofer rechazó el viaje. Podés crear uno nuevo y asignarlo a otro chofer.</p>
        )}
        {viaje.estado === "VENCIDO" && (
          <p className="note note--warn">Se cerró la ventana de inicio sin que el viaje arrancara.</p>
        )}

        <div className="stat-grid">
          <div className="stat">
            <p className="stat__label">Duración estimada</p>
            <p className={`stat__value${viaje.duracion_estimada == null ? " stat__value--muted" : ""}`}>{formatDuracion(viaje.duracion_estimada)}</p>
          </div>
          <div className="stat">
            <p className="stat__label">Duración real</p>
            <p className={`stat__value${viaje.duracion_real == null ? " stat__value--muted" : overTime ? " stat__value--err" : ""}`}>
              {formatDuracion(viaje.duracion_real)}
            </p>
            {viaje.duracion_real == null && <p className="stat__hint">Al cerrar el viaje</p>}
          </div>
          <div className="stat">
            <p className="stat__label">Km del recorrido</p>
            <p className={`stat__value${kmRuta == null ? " stat__value--muted" : ""}`}>{formatKm(kmRuta)}</p>
            <p className="stat__hint">Medidos sobre la ruta del mapa</p>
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
                  const { calle, localidad } = separarDireccion(p.direccion);
                  return (
                    <div className="tl-item" key={p.orden}>
                      <div className="tl-marker">
                        <span className={`tl-marker__dot${done ? " done" : ""}`} />
                        <span className="tl-marker__line" />
                      </div>
                      <div className="tl-body">
                        <strong>{p.orden}. {calle}</strong>
                        <span>{localidad ? `${localidad} · ` : ""}{done ? "Entregada" : "Pendiente"}</span>
                      </div>
                      <div className="tl-time">{p.fecha_entrega ? `${fmtHora24(p.fecha_entrega)} h` : "—"}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="card">
              <p className="card-title">Carga</p>
              <p className="card-sub">Lo que se pidió al crear el viaje</p>
              <div className="kv-grid">
                <div className="kv">
                  <span>Condiciones requeridas</span>
                  {viaje.condiciones_requeridas.length > 0 ? (
                    <div className="cred-list">
                      {viaje.condiciones_requeridas.map((c) => <span key={c} className="cond">{etiquetaCondicion(c)}</span>)}
                    </div>
                  ) : (
                    <strong>Ninguna</strong>
                  )}
                </div>
                <div className="kv">
                  <span>Indicaciones</span>
                  <strong className={viaje.descripcion ? "kv__texto" : undefined}>{viaje.descripcion || "—"}</strong>
                </div>
                <div className="kv">
                  <span>Pedido por</span>
                  <strong>{viaje.creador.nombre} {viaje.creador.apellido}</strong>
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
                      <div className="billing-row__sub">Al momento de asignar</div>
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
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

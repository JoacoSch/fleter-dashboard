"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { api } from "@/lib/api";
import { apiPyme } from "@/lib/api-pyme";
import type { ViajePyme } from "@/lib/types-pyme";
import { ESTADO_LABEL, ESTADO_LABEL_ACTIVO } from "@/lib/estados";
import { ordenarParadas, separarDireccion, formatKm, fmtDiaLargo, fmtHora24, formatHoras, PUNTUALIDAD_LABEL } from "@/lib/viajes";
import { etiquetaTipoVehiculo } from "@/lib/vehiculos";
import { formatARS, formatDuracion, fmtDate, fmtTime, fmtPrecio } from "@/lib/utils";
import MapaRuta from "@/components/MapaRuta";
import Select from "@/components/Select";
import { TARIFA_NOTA } from "@/components/conductor/TripCard";
import Aviso from "@/components/Aviso";
import { cargaDeclarada, textoParadaDeclarada, textoServicio } from "@/lib/precio-v2";

/** Vehículos propios del chofer (`GET /api/conductores/mis-vehiculos`). */
interface MiVehiculo {
  id_vehiculo: number;
  patente: string;
  marca: string;
  modelo: string;
  tipo_vehiculo: string;
}

const ORIGEN_LABEL: Record<string, string> = { CLIENTE: "La PyME", CONDUCTOR: "Vos", ADMIN: "Fleter", SISTEMA: "Automático" };
const CAUSA_LABEL: Record<string, string> = {
  CHOFER: "Lo cancelaste vos",
  ORGANIZACION: "Lo canceló la PyME",
  ADMIN: "Lo canceló Fleter",
  DESVINCULACION: "Se canceló al desvincularse",
};
const esCarrera = (e: unknown) => (e as { status?: number })?.status === 409;

export default function ViajeConductorPage() {
  const { id } = useParams<{ id: string }>();
  const idViaje = Number(id);
  const [viaje, setViaje] = useState<ViajePyme | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [km, setKm] = useState<number | null>(null);
  const [vehiculos, setVehiculos] = useState<MiVehiculo[]>([]);
  const [idVehiculo, setIdVehiculo] = useState<number | "">("");
  const [enviando, setEnviando] = useState(false);
  const [accionError, setAccionError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    apiPyme
      .viajeChofer(idViaje)
      .then(setViaje)
      .catch((e) => setError(e instanceof Error ? e.message : "No se pudo cargar el viaje"));
  }, [idViaje]);

  // Los vehículos sólo hacen falta para confirmar.
  const porConfirmar = viaje?.estado === "ASIGNADO";
  useEffect(() => {
    if (!porConfirmar) return;
    api
      .get<MiVehiculo[]>("/api/conductores/mis-vehiculos")
      .then((vs) => {
        setVehiculos(vs);
        // Con un solo vehículo no hay nada que elegir: queda elegido.
        if (vs.length === 1) setIdVehiculo(vs[0].id_vehiculo);
      })
      .catch(() => setVehiculos([]));
  }, [porConfirmar]);

  /** Corre una acción del chofer. Ante el 409 de carrera recarga y avisa; no reintenta. */
  async function accion(fn: () => Promise<unknown>, ok: string) {
    setEnviando(true);
    setAccionError(null);
    setAviso(null);
    try {
      await fn();
      setAviso(ok);
    } catch (e) {
      setAccionError(
        esCarrera(e)
          ? "El viaje cambió mientras lo modificabas (la PyME pudo cancelarlo o reasignarlo). Ya lo recargamos."
          : e instanceof Error
            ? e.message
            : "No se pudo completar la acción"
      );
    } finally {
      try {
        setViaje(await apiPyme.viajeChofer(idViaje));
      } catch (e) {
        // Reasignado a otro chofer: deja de ser suyo y el backend responde 404.
        setError(e instanceof Error ? e.message : "No se pudo cargar el viaje");
      }
      setEnviando(false);
    }
  }

  const volver = (
    <Link href="/conductor/mis-viajes" className="btn btn--ghost back-link">
      <ArrowLeft size={14} /> Mis viajes
    </Link>
  );

  if (error) return <div>{volver}<Aviso>{error}</Aviso></div>;
  if (!viaje) {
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

  const paradas = ordenarParadas(viaje.paradas.map((p) => ({ ...p, direccion: p.direccion ?? "Sin dirección" })));
  const origen = paradas[0];
  const destino = paradas.length > 1 ? paradas[paradas.length - 1] : null;
  const entregadas = paradas.filter((p) => p.estado === "ENTREGADO").length;
  const cancelable = viaje.estado === "ASIGNADO" || viaje.estado === "CONFIRMADO";
  const precio = viaje.precio_real ?? viaje.precio_estimado;

  return (
    <div>
      {volver}
      <div className="vd">
        <div className="vd__top">
          <div className="vd__map">
            <MapaRuta paradas={paradas} ruta={viaje.ruta_planeada} onDistancia={setKm} />
          </div>

          <div className="card vd__summary">
            <div className="vd__tags">
              <span className={`status ${viaje.estado}`}>{ESTADO_LABEL[viaje.estado] ?? viaje.estado}</span>
              {viaje.vencido && <span className="badge-vencido">Vencido</span>}
              <span className={`zone-tag ${viaje.zona}`}>{viaje.zona}</span>
              <span className="trip-row__id">VJ-{viaje.id_viaje}</span>
            </div>
            <p className="vd__when">{fmtDiaLargo(viaje.fecha_programada)} · {fmtHora24(viaje.fecha_programada)} h</p>
            <p className="note">{viaje.organizacion.nombre} · {ESTADO_LABEL_ACTIVO[viaje.estado]}</p>

            <div className="route-stops route-stops--grande">
              {origen && (
                <div className="route-stop">
                  <div className="route-stop__calle">{separarDireccion(origen.direccion).calle}</div>
                  <div className="route-stop__loc">{separarDireccion(origen.direccion).localidad || "Retiro"}</div>
                </div>
              )}
              {paradas.length > 2 && <div className="route-stops__extra">+ {paradas.length - 2} parada{paradas.length - 2 !== 1 ? "s" : ""} en el medio</div>}
              {destino && (
                <div className="route-stop route-stop--dest">
                  <div className="route-stop__calle">{separarDireccion(destino.direccion).calle}</div>
                  <div className="route-stop__loc">{separarDireccion(destino.direccion).localidad || "Entrega"}</div>
                </div>
              )}
            </div>

            {precio != null && (
              <div className="vd__price-block">
                <p className="vd__price-label">{viaje.precio_real != null ? "Precio final" : "Tarifa del viaje"}</p>
                <p className="vd__price"><sup>$</sup>{fmtPrecio(precio)}</p>
                <p className="vd__price-hint">{viaje.precio_real != null ? "Antes de la comisión de Fleter" : TARIFA_NOTA}</p>
              </div>
            )}

            {viaje.estado === "ASIGNADO" && (
              <div className="stack stack--tight">
                <label className="metric__label" htmlFor="vehiculo">¿Con qué vehículo lo hacés?</label>
                <Select
                  id="vehiculo"
                  value={idVehiculo}
                  onChange={setIdVehiculo}
                  placeholder="Elegí un vehículo…"
                  opciones={vehiculos.map((v) => ({ value: v.id_vehiculo, label: `${v.marca} ${v.modelo}`, detalle: v.patente }))}
                />
                {vehiculos.length === 0 && (
                  <Aviso tipo="warn">Para confirmar necesitás un vehículo. <Link href="/conductor/registro-vehiculo" className="auth-link">Cargá uno</Link>.</Aviso>
                )}
                <div className="cluster">
                  <button
                    type="button"
                    className="btn btn--primary"
                    disabled={enviando || idVehiculo === ""}
                    onClick={() => accion(() => apiPyme.confirmarViaje(idViaje, Number(idVehiculo)), "Viaje confirmado")}
                  >
                    {enviando ? "Enviando..." : "Confirmar viaje"}
                  </button>
                  <button
                    type="button"
                    className="btn btn--danger"
                    disabled={enviando}
                    onClick={() => {
                      if (window.confirm("¿Rechazar este viaje? No se puede deshacer.")) void accion(() => apiPyme.rechazarViaje(idViaje), "Viaje rechazado");
                    }}
                  >
                    Rechazar
                  </button>
                </div>
              </div>
            )}

            {viaje.estado === "CONFIRMADO" && (
              <p className="note">
                Lo iniciás desde la app, <strong>estando en el origen</strong> y dentro de la ventana de inicio. El GPS
                arranca recién después de iniciar. Si no lo iniciás a tiempo, el viaje vence.
              </p>
            )}

            {cancelable && viaje.estado === "CONFIRMADO" && (
              <div className="cluster">
                <button
                  type="button"
                  className="btn btn--danger"
                  disabled={enviando}
                  onClick={() => {
                    if (window.confirm("¿Cancelar este viaje? Solo podés hacerlo antes de iniciarlo.")) void accion(() => apiPyme.cancelarViajeChofer(idViaje), "Viaje cancelado");
                  }}
                >
                  Cancelar viaje
                </button>
              </div>
            )}
            {cancelable && viaje.estado === "ASIGNADO" && (
              <p className="note">Si no podés hacerlo, rechazalo: la PyME lo reasigna a otro chofer.</p>
            )}

            {viaje.estado === "CANCELADO" && viaje.causa_cancelacion && (
              <Aviso tipo="warn">
                {CAUSA_LABEL[viaje.causa_cancelacion]}
                {viaje.motivo_cancelacion ? ` · ${viaje.motivo_cancelacion}` : ""}
              </Aviso>
            )}
            {viaje.estado === "VENCIDO" && (
              <Aviso tipo="warn">Se cerró la ventana de inicio sin que el viaje arrancara.</Aviso>
            )}
            {viaje.estado === "FINALIZADO" && viaje.cerrado_por === "ORGANIZACION" && (
              <Aviso tipo="warn">La PyME finalizó el viaje porque no tocaste «Salir» en la última parada.</Aviso>
            )}
            {viaje.estado === "FINALIZADO" && viaje.cerrado_por === "AUTOMATICO" && (
              <Aviso tipo="warn">
                El viaje se cerró automáticamente{viaje.cierre?.incompleto ? " sin que llegaras a todas las paradas" : ""}.
              </Aviso>
            )}
            {aviso && <p className="note">{aviso}</p>}
            {accionError && <Aviso>{accionError}</Aviso>}
          </div>
        </div>

        <div className="stat-grid">
          <div className="stat">
            <p className="stat__label">Distancia</p>
            <p className={`stat__value${(viaje.estimado?.distancia_km ?? km) == null ? " stat__value--muted" : ""}`}>
              {formatKm(viaje.estimado?.distancia_km ?? km)}
            </p>
            <p className="stat__hint">{viaje.estimado?.distancia_km != null ? "Planificada" : "Medida sobre la ruta del mapa"}</p>
          </div>
          <div className="stat">
            <p className="stat__label">Duración estimada</p>
            <p className={`stat__value${viaje.duracion_estimada == null ? " stat__value--muted" : ""}`}>{formatDuracion(viaje.duracion_estimada)}</p>
            {viaje.estimado && (
              <p className="stat__hint">Manejo {formatHoras(viaje.estimado.manejo_horas)} · peón {formatHoras(viaje.estimado.peon_horas)}</p>
            )}
          </div>
          <div className="stat">
            <p className="stat__label">Paradas</p>
            <p className="stat__value">{entregadas}<span className="muted">/{paradas.length}</span></p>
            <p className="stat__hint">entregadas</p>
          </div>
          <div className="stat">
            <p className="stat__label">{viaje.fecha_inicio ? "Inicio real" : "Horario"}</p>
            <p className="stat__value">{fmtHora24(viaje.fecha_inicio ?? viaje.fecha_programada)}</p>
            <p className="stat__hint">
              {viaje.puntualidad_inicio ? PUNTUALIDAD_LABEL[viaje.puntualidad_inicio] : "programado"}
            </p>
          </div>
        </div>

        <div className="vd__grid">
          <div className="vd__col">
            <div className="card">
              <p className="card-title">Paradas en orden</p>
              <p className="card-sub">La primera es el origen: ahí iniciás. En cada parada confirmás al llegar y tocás «Salir» al irte (desde la app)</p>
              <div className="timeline">
                {paradas.map((p) => {
                  const done = p.estado === "ENTREGADO";
                  const { calle, localidad } = separarDireccion(p.direccion);
                  const enParada = p.llegada_real && !p.salida_real;
                  const situacion = p.no_visitada
                    ? "No visitada"
                    : enParada
                      ? p.salida_detectada ? "Parece que ya saliste: tocá «Salir» en la app" : "En la parada"
                      : done ? "Entregada" : "Pendiente";
                  const declarado = textoParadaDeclarada(p);
                  return (
                    <div className="tl-item" key={p.orden}>
                      <div className="tl-marker">
                        <span className={`tl-marker__dot${done ? " done" : ""}`} />
                        <span className="tl-marker__line" />
                      </div>
                      <div className="tl-body">
                        <strong>{p.orden}. {calle}</strong>
                        <span>{localidad ? `${localidad} · ` : ""}{situacion}{declarado ? ` · ${declarado}` : ""}</span>
                      </div>
                      <div className="tl-time">
                        {p.llegada_real ?? p.fecha_entrega
                          ? `${fmtHora24((p.llegada_real ?? p.fecha_entrega)!)} h`
                          : p.llegada_estimada
                            ? `~${fmtHora24(p.llegada_estimada)} h`
                            : "—"}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="card">
              <p className="card-title">Carga</p>
              <div className="kv-grid">
                <div className="kv">
                  <span>Motivo</span>
                  <strong className={viaje.motivo ? "kv__texto" : undefined}>{viaje.motivo || "—"}</strong>
                </div>
                {textoServicio(viaje) && (
                  <div className="kv"><span>Servicio</span><strong>{textoServicio(viaje)}</strong></div>
                )}
                {cargaDeclarada(viaje).map(([k, v]) => (
                  <div className="kv" key={k}><span>{k}</span><strong>{v}</strong></div>
                ))}
                <div className="kv">
                  <span>Indicaciones de la PyME</span>
                  <strong className="kv__texto">{viaje.descripcion || "—"}</strong>
                </div>
              </div>
            </div>

            <div className="card">
              <p className="card-title">Historial de estados</p>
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
              <p className="card-title">PyME</p>
              <p className="vd__persona">{viaje.organizacion.nombre}</p>
              {viaje.creador && (
                <p className="contacto__vacio">Pedido por {viaje.creador.nombre} {viaje.creador.apellido}</p>
              )}
            </div>

            <div className="card">
              <p className="card-title">Vehículo</p>
              {viaje.vehiculo ? (
                <div className="kv-grid">
                  <div className="kv"><span>Patente</span><strong className="patente">{viaje.vehiculo.patente}</strong></div>
                  <div className="kv"><span>Tipo</span><strong>{etiquetaTipoVehiculo(viaje.vehiculo.tipo_vehiculo)}</strong></div>
                  <div className="kv"><span>Modelo</span><strong>{viaje.vehiculo.marca} {viaje.vehiculo.modelo}</strong></div>
                </div>
              ) : <p className="contacto__vacio">Lo elegís al confirmar el viaje</p>}
            </div>

            {viaje.precio_real != null && viaje.precio_estimado != null && viaje.precio_real !== viaje.precio_estimado && (
              <div className="card">
                <p className="card-title">Ajuste al cierre</p>
                <div className="billing-rows">
                  <div className="billing-row"><span className="billing-row__label">Estimado</span><span className="billing-row__amount">{formatARS(viaje.precio_estimado)}</span></div>
                  <div className="billing-row"><span className="billing-row__label">Final</span><span className="billing-row__amount">{formatARS(viaje.precio_real)}</span></div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

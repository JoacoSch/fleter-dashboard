"use client";

import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useViajeActivo } from "@/hooks/useViajeActivo";
import type { ViajeFinalizadoPayload } from "@/hooks/useViajeActivo";
import { apiPyme } from "@/lib/api-pyme";
import { useOrganizacion } from "@/hooks/useOrganizacion";
import { esDesgloseV2, type DesglosePrecioV1, type ViajePyme } from "@/lib/types-pyme";
import { CERRADO_POR_LABEL } from "@/lib/precio-v2";
import { fmtHora24 } from "@/lib/viajes";
import DesglosePrecio from "@/components/DesglosePrecio";
import { formatARS } from "@/lib/utils";
import { formatHoras } from "@/lib/viajes";
import { ESTADO_LABEL_ACTIVO, esEnCurso } from "@/lib/estados";
import { ChevronLeft, Truck, AlertTriangle, Package } from "lucide-react";
import MapaRuta from "@/components/MapaRuta";
import ContactoConductor from "@/components/ContactoConductor";
import Aviso from "@/components/Aviso";

const ESTADO_LABELS: Record<string, string> = ESTADO_LABEL_ACTIVO;

// ── List view ────────────────────────────────────────────────────────────────

function ViajeListView() {
  const { id: orgId } = useOrganizacion();
  const [viajes, setViajes] = useState<ViajePyme[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (orgId == null) return;
    apiPyme.viajes(orgId, { grupo: "en_curso" })
      .then(setViajes)
      .catch(() => setViajes([]))
      .finally(() => setLoading(false));
  }, [orgId]);

  // Single active trip → auto-redirect (in effect to avoid setState-during-render).
  // Must run before any conditional return to keep hook order stable.
  useEffect(() => {
    if (!loading && viajes.length === 1) {
      router.replace(`/viaje-activo?id=${viajes[0].id_viaje}`);
    }
  }, [loading, viajes, router]);

  if (loading) {
    return (
      <div className="viaje-activo-list">
        <div className="section-header"><h2>Viajes en curso</h2></div>
        {[1, 2].map((i) => (
          <div key={i} className="card skeleton skeleton--row" />
        ))}
      </div>
    );
  }

  if (viajes.length === 0) {
    return (
      <div className="viaje-activo-list">
        <div className="section-header"><h2>Viajes en curso</h2></div>
        <div className="card va-empty">
          <Truck size={36} className="va-empty__icon" />
          <p className="va-empty__title">No tenés viajes en curso</p>
          <p className="va-empty__text">
            Un viaje aparece acá cuando el chofer lo inicia en el origen. Los que están asignados o
            confirmados pero todavía no arrancaron figuran como <strong>Próximo</strong> en Viajes, con su mapa y detalle.
          </p>
          <div className="va-empty__actions">
            <Link href="/viajes" className="btn">Ver viajes</Link>
            <Link href="/pedir-viaje" className="btn btn--primary">Pedir un viaje</Link>
          </div>
        </div>
      </div>
    );
  }

  if (viajes.length === 1) return null;

  return (
    <div className="viaje-activo-list">
      <div className="section-header mb-20">
        <div>
          <h2>Viajes en curso</h2>
          <p className="section-header__sub">
            {viajes.length} viajes activos — seleccioná uno para seguirlo
          </p>
        </div>
      </div>

      <div className="stack">
        {viajes.map((v) => {
          const destino = v.paradas.length > 0
            ? v.paradas.reduce((m, p) => p.orden > m.orden ? p : m, v.paradas[0]).direccion ?? "—"
            : "—";
          const origen = v.paradas.length > 0
            ? v.paradas.reduce((m, p) => p.orden < m.orden ? p : m, v.paradas[0]).direccion ?? "—"
            : "—";
          return (
            <Link
              key={v.id_viaje}
              href={`/viaje-activo?id=${v.id_viaje}`}
              className="card viaje-activo-list__item"
            >
              <div className="viaje-activo-list__item-header">
                <span className="viaje-activo-list__id">VJ-{v.id_viaje}</span>
                <span className="viaje-activo-list__estado">{ESTADO_LABELS[v.estado] ?? v.estado}</span>
              </div>
              <div className="viaje-activo-list__route">
                <div className="viaje-activo-list__stop">
                  <span className="viaje-activo-list__dot viaje-activo-list__dot--origin" />
                  <span>{origen}</span>
                </div>
                <div className="viaje-activo-list__line" />
                <div className="viaje-activo-list__stop">
                  <span className="viaje-activo-list__dot viaje-activo-list__dot--dest" />
                  <span>{destino}</span>
                </div>
              </div>
              <div className="viaje-activo-list__footer">
                {v.conductor && (
                  <span>
                    {v.conductor.nombre} {v.conductor.apellido}
                  </span>
                )}
                {v.precio_estimado != null && <span>{formatARS(v.precio_estimado)} est.</span>}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

// ── Finalizado overlay ───────────────────────────────────────────────────────

function FinalizadoOverlay({ data }: { data: ViajeFinalizadoPayload }) {
  const cierre =
    data.cerrado_por && data.cerrado_por !== "CHOFER"
      ? `${CERRADO_POR_LABEL[data.cerrado_por]}${data.incompleto ? ": el chofer no llegó a todas las paradas" : ""}`
      : "El chofer completó todas las entregas";
  return (
    <div className="finalizado-overlay">
      <div className="card finalizado-overlay__card">
        <div className="finalizado-overlay__icon">✓</div>
        <h2>Viaje finalizado</h2>
        <p className="finalizado-overlay__sub">{cierre}</p>
        <div className="finalizado-overlay__cost">
          <p className="finalizado-overlay__cost-label">Costo final</p>
          <p className="finalizado-overlay__cost-value">{formatARS(data.precio_real)}</p>
          {data.desglose && !esDesgloseV2(data.desglose) && (
            <div className="finalizado-overlay__desglose">
              {data.desglose.distancia_km > 0 && <span>{data.desglose.distancia_km.toFixed(1)} km</span>}
              {data.desglose.tiempo_horas > 0 && <span>{(data.desglose.tiempo_horas * 60).toFixed(0)} min</span>}
            </div>
          )}
        </div>
        {data.real && (
          <p className="finalizado-overlay__sub">
            Duró {formatHoras(data.real.total_horas)} (manejo {formatHoras(data.real.manejo_horas)} · peón {formatHoras(data.real.peon_horas)})
            {data.estimado ? ` · estimado ${formatHoras(data.estimado.total_horas)}` : ""}
          </p>
        )}
        {data.remito_url && (
          <a href={data.remito_url} target="_blank" rel="noreferrer" className="btn btn--block mb-10">
            Descargar remito
          </a>
        )}
        <Link href={`/viajes/${data.id_viaje}`} className="btn btn--ghost btn--block">
          Ver estimado vs real
        </Link>
      </div>
    </div>
  );
}

/** Desglose en vivo de un viaje v1 (anterior al Precio v2): tarifas por zona y hora pico. */
function DesgloseVivoV1({ d: d1, precioEstimado }: { d: DesglosePrecioV1; precioEstimado: number | null }) {
  return (
    <div className="viaje-track__section">
      <p className="viaje-track__section-title">Desglose</p>
      <div className="viaje-track__desglose">
        {d1.tarifa_km != null && (
          <div className="viaje-track__desglose-row">
            <span>Tarifa km</span><span>{formatARS(d1.tarifa_km)}</span>
          </div>
        )}
        {d1.distancia_km > 0 && (
          <div className="viaje-track__desglose-row">
            <span>Distancia</span><span>{d1.distancia_km.toFixed(1)} km</span>
          </div>
        )}
        {/*
          En un viaje MIXTO no se factura el total medido: se cobra la
          distancia por la parte en provincia y el tiempo por la parte
          en CABA. Sólo se muestran estas filas cuando lo facturado
          difiere del total, para no repetir el mismo número en los
          viajes de zona pura.
        */}
        {d1.distancia_provincia != null &&
          d1.distancia_provincia < d1.distancia_km && (
            <div className="viaje-track__desglose-row">
              <span>Distancia facturada</span>
              <span>{d1.distancia_provincia.toFixed(1)} km</span>
            </div>
          )}
        {d1.tiempo_horas > 0 && (
          <div className="viaje-track__desglose-row">
            <span>Tiempo</span><span>{(d1.tiempo_horas * 60).toFixed(0)} min</span>
          </div>
        )}
        {d1.tiempo_capital != null &&
          d1.tiempo_capital < d1.tiempo_horas && (
            <div className="viaje-track__desglose-row">
              <span>Tiempo facturado</span>
              <span>{(d1.tiempo_capital * 60).toFixed(0)} min</span>
            </div>
          )}
        {d1.es_hora_pico && (
          <div className="viaje-track__desglose-row viaje-track__desglose-row--warn">
            <span>⚡ Hora pico</span><span>activo</span>
          </div>
        )}
        <div className="viaje-track__desglose-total">
          <span>Estimado</span><span>{precioEstimado != null ? formatARS(precioEstimado) : "—"}</span>
        </div>
      </div>
    </div>
  );
}

// ── Tracking view ────────────────────────────────────────────────────────────

function TrackingView({ idViaje }: { idViaje: number }) {
  const { id: orgId } = useOrganizacion();
  const { viaje, costo, estado, ultimaPos, ruta, eta, alertas, finalizado, cancelado, loading, error, recargar } =
    useViajeActivo(idViaje, orgId);
  const [panelOpen, setPanelOpen] = useState(true);
  const [finalizando, setFinalizando] = useState<"confirmar" | "enviando" | null>(null);
  const [errorFinalizar, setErrorFinalizar] = useState<string | null>(null);

  /** Tarea 5: la PyME cierra el viaje cuando el chofer no tocó "Salir". */
  async function finalizar() {
    if (orgId == null) return;
    setFinalizando("enviando");
    setErrorFinalizar(null);
    try {
      await apiPyme.finalizarViaje(orgId, idViaje);
    } catch (e) {
      setErrorFinalizar(e instanceof Error ? e.message : "No se pudo finalizar el viaje");
    } finally {
      setFinalizando(null);
      await recargar();
    }
  }

  if (loading) {
    return (
      <div className="viaje-track">
        <div className="viaje-track__map">
          <div className="viaje-track__map-canvas">
            <div className="viaje-track__map-empty">
              <div className="viaje-track__map-empty-icon">🗺️</div>
              <p>Cargando viaje...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return <div style={{ margin: 32 }}><Aviso>{error}</Aviso></div>;
  }

  if (!viaje) return null;

  const paradas = [...viaje.paradas]
    .sort((a, b) => a.orden - b.orden)
    .map((p) => ({ ...p, direccion: p.direccion ?? "Sin dirección" }));
  const paradasEntregadas = paradas.filter((p) => p.estado === "ENTREGADO").length;
  const estadoActual = estado ?? viaje.estado;

  // Un link viejo (o el banner de antes) puede traer un viaje que todavía no
  // arrancó. No hay nada que seguir en vivo: se manda al detalle, que tiene mapa.
  if (!finalizado && !esEnCurso(estadoActual)) {
    const motivoFin =
      estadoActual === "CANCELADO"
        ? cancelado?.motivo
          ? `Se canceló: ${cancelado.motivo}.`
          : "El viaje fue cancelado."
        : estadoActual === "VENCIDO"
          ? "Se cerró la ventana de inicio sin que el chofer arrancara."
          : null;
    return (
      <div className="viaje-activo-list viaje-activo-list--padded">
        <div className="empty-state">
          <div className="empty-state__icon"><Truck size={24} /></div>
          <p className="empty-state__title">VJ-{viaje.id_viaje} no está en curso</p>
          <p className="empty-state__text">
            Estado: {ESTADO_LABELS[estadoActual] ?? estadoActual}.{" "}
            {motivoFin ?? "El seguimiento en vivo empieza cuando el chofer inicia el viaje; mientras tanto podés ver el recorrido y los datos en el detalle."}
          </p>
          <Link href={`/viajes/${viaje.id_viaje}`} className="btn btn--primary">Ver detalle del viaje</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="viaje-track">
      {finalizado && <FinalizadoOverlay data={finalizado} />}

      {/* Map area */}
      <div className="viaje-track__map">
        {/* Floating top-left: back + trip ID */}
        <div className="viaje-track__map-topbar">
          <Link href="/viaje-activo" className="viaje-track__back-btn">
            <ChevronLeft size={16} />
            Volver
          </Link>
          <div className="viaje-track__map-id">VJ-{viaje.id_viaje}</div>
          <div className="viaje-track__estado-badge">
            <span className="nav-item__live-dot" />
            {ESTADO_LABELS[estadoActual] ?? estadoActual.replace(/_/g, " ")}
          </div>
        </div>

        <div className="viaje-track__map-canvas">
          <MapaRuta paradas={paradas} ultimaPos={ultimaPos} ruta={ruta} seguirConductor />
        </div>

        {/* Floating bottom: ETA pill (el acumulado no se muestra por diseño) */}
        {eta && (
          <div className="viaje-track__cost-pill">
            <span className="viaje-track__cost-label">Llega en</span>
            <span className="viaje-track__cost-value">~{eta.minutos_restantes} min</span>
          </div>
        )}

        {/* Floating alerts */}
        {alertas.length > 0 && (
          <div className="viaje-track__alerts">
            {alertas.slice(0, 2).map((a) => (
              <div key={a.id} className={`viaje-track__alert viaje-track__alert--${a.tipo}`}>
                <AlertTriangle size={13} />
                <span>{a.mensaje}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Info panel */}
      <div className={`viaje-track__panel${panelOpen ? "" : " viaje-track__panel--collapsed"}`}>
        <button
          type="button"
          className="viaje-track__panel-toggle"
          onClick={() => setPanelOpen((v) => !v)}
          aria-label={panelOpen ? "Ocultar panel" : "Mostrar panel"}
        >
          {panelOpen ? "›" : "‹"}
        </button>

        <div className="viaje-track__panel-content">
          {/* Conductor */}
          {viaje.conductor && (
            <div className="viaje-track__section">
              <p className="viaje-track__section-title">Chofer</p>
              <div className="viaje-track__conductor">
                <div className="viaje-track__conductor-avatar">
                  {viaje.conductor.nombre[0]}{viaje.conductor.apellido[0]}
                </div>
                <div className="viaje-track__conductor-info">
                  <p className="viaje-track__conductor-name">
                    {viaje.conductor.nombre} {viaje.conductor.apellido}
                  </p>
                  <div className="viaje-track__conductor-meta">
                    {viaje.vehiculo && (
                      <span>{viaje.vehiculo.tipo_vehiculo}</span>
                    )}
                  </div>
                  {viaje.vehiculo && (
                    <div className="viaje-track__vehiculo-info">
                      <span className="viaje-track__patente-sm">{viaje.vehiculo.patente}</span>
                      <span className="viaje-track__vehiculo-nombre">{viaje.vehiculo.marca} {viaje.vehiculo.modelo}</span>
                    </div>
                  )}
                </div>
              </div>
              {/* Antes era un `tel:` pelado: en desktop no hacía nada. */}
              <ContactoConductor telefono={viaje.conductor.telefono} compacto />
            </div>
          )}

          {/* Paradas */}
          <div className="viaje-track__section">
            <div className="viaje-track__section-header">
              <p className="viaje-track__section-title">Paradas</p>
              <span className="viaje-track__section-badge">{paradasEntregadas}/{paradas.length}</span>
            </div>
            <div className="viaje-track__stops">
              {paradas.map((p, idx) => {
                const isDone = p.estado === "ENTREGADO";
                const isLast = idx === paradas.length - 1;
                const firstPending = paradas.find((s) => s.estado === "PENDIENTE");
                // Paso 3: el chofer llega (confirma) y después sale. Entre las dos cosas está en la parada.
                const enParada = p.llegada_real != null && p.salida_real == null;
                const isActive = enParada || (!isDone && p.orden === firstPending?.orden && !paradas.some((s) => s.llegada_real != null && s.salida_real == null));
                const statusVariant = enParada ? "active" : isDone ? "done" : isActive ? "active" : "pending";
                const hora = (iso: string) => new Date(iso).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
                const llegada = p.llegada_real ?? p.fecha_entrega;
                const statusLabel = enParada
                  ? `En la parada desde las ${hora(p.llegada_real!)}${p.peon_estimado_min != null ? ` · ${p.peon_estimado_min} min estimados` : ""}`
                  : isDone
                  ? `Llegó${llegada ? ` ${hora(llegada)}` : ""}${p.salida_real ? ` · salió ${hora(p.salida_real)}` : ""}`
                  : isActive
                  ? `En camino${p.llegada_estimada ? ` · llega ~${hora(p.llegada_estimada)}` : ""}`
                  : p.llegada_estimada
                  ? `Pendiente · ~${hora(p.llegada_estimada)}`
                  : "Pendiente";
                return (
                  <div key={p.orden} className="viaje-track__stop-row">
                    <div className="viaje-track__stop-rail">
                      <div className={`viaje-track__stop-dot${isDone ? " is-done" : ""}`}>
                        {isDone ? "✓" : p.orden}
                      </div>
                      {!isLast && <div className={`viaje-track__stop-line${isDone ? " is-done" : ""}`} />}
                    </div>
                    <div className="viaje-track__stop-info">
                      <p className={`viaje-track__stop-addr${isDone ? " is-done" : ""}`}>{p.direccion}</p>
                      <p className={`viaje-track__stop-status viaje-track__stop-status--${statusVariant}`}>
                        {isDone && <Package size={9} className="viaje-track__stop-status-icon" />}
                        {statusLabel}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Costo desglose: v1 (viajes viejos) */}
          {costo?.desglose && !esDesgloseV2(costo.desglose) && (
            <DesgloseVivoV1 d={costo.desglose} precioEstimado={viaje.precio_estimado ?? null} />
          )}

          {/* Costo desglose: v2. El acumulado en vivo no se muestra por diseño; sí cómo se arma el estimado. */}
          {esDesgloseV2(viaje.precio_estimado_desglose) && (
            <div className="viaje-track__section">
              <p className="viaje-track__section-title">Cómo se calcula el estimado</p>
              <DesglosePrecio d={viaje.precio_estimado_desglose} />
            </div>
          )}

          {/* Tarea 5: cierre sin "Salir" */}
          {viaje.cierre && esEnCurso(estadoActual) && (
            <div className="viaje-track__section">
              <p className="viaje-track__section-title">Cierre</p>
              {viaje.cierre.cierre_manual_habilitado ? (
                <>
                  <p className="note">
                    {viaje.cierre.motivo_habilitacion === "GPS"
                      ? "El GPS detectó que el chofer salió de la última parada, pero no tocó «Salir»."
                      : "Pasó la hora prevista de fin y el chofer no tocó «Salir»."}{" "}
                    Podés finalizar el viaje.
                  </p>
                  {finalizando === "confirmar" ? (
                    <div className="cluster" style={{ marginTop: 8 }}>
                      <button type="button" className="btn btn--primary" onClick={finalizar}>Confirmar y finalizar</button>
                      <button type="button" className="btn btn--ghost" onClick={() => setFinalizando(null)}>Volver</button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="btn btn--primary"
                      style={{ marginTop: 8 }}
                      disabled={finalizando === "enviando"}
                      onClick={() => setFinalizando("confirmar")}
                    >
                      {finalizando === "enviando" ? "Finalizando..." : "Finalizar viaje"}
                    </button>
                  )}
                </>
              ) : (
                <p className="note">
                  {viaje.cierre.cierre_manual_desde
                    ? `Si el chofer no toca «Salir», podés finalizarlo desde las ${fmtHora24(viaje.cierre.cierre_manual_desde)} h.`
                    : "Si el chofer no toca «Salir» en la última parada, vas a poder finalizarlo cuando llegue ahí."}
                </p>
              )}
              {viaje.cierre.cierre_automatico_en && (
                <p className="note">Si nadie lo cierra, se cierra solo a las {fmtHora24(viaje.cierre.cierre_automatico_en)} h.</p>
              )}
              {errorFinalizar && <Aviso onCerrar={() => setErrorFinalizar(null)}>{errorFinalizar}</Aviso>}
            </div>
          )}

          {/* ETA + precio estimado */}
          <div className="viaje-track__section viaje-track__section--eta">
            <div className="viaje-track__eta-row">
              <span>Precio estimado</span>
              <span>{viaje.precio_estimado != null ? formatARS(viaje.precio_estimado) : "—"}</span>
            </div>
            <div className="viaje-track__eta-row viaje-track__eta-row--muted">
              <span>ETA</span>
              <span>—</span>
            </div>
          </div>

          {/* Alertas */}
          {alertas.length > 0 && (
            <div className="viaje-track__section">
              <p className="viaje-track__section-title">Alertas</p>
              <div className="stack stack--tight">
                {alertas.map((a) => (
                  <div key={a.id} className={`viaje-track__alert-item viaje-track__alert-item--${a.tipo}`}>
                    <AlertTriangle size={12} />
                    <div>
                      <p>{a.mensaje}</p>
                      <span>{new Date(a.timestamp).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Entry point ──────────────────────────────────────────────────────────────

function ViajeActivoContent() {
  const searchParams = useSearchParams();
  const idParam = searchParams.get("id");

  if (idParam) {
    const idViaje = parseInt(idParam, 10);
    return <TrackingView idViaje={idViaje} />;
  }

  return <ViajeListView />;
}

export default function ViajeActivoPage() {
  return (
    <Suspense>
      <ViajeActivoContent />
    </Suspense>
  );
}

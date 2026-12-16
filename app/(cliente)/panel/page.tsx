"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useOrganizacion } from "@/hooks/useOrganizacion";
import { apiPyme } from "@/lib/api-pyme";
import { hoyAR } from "@/lib/series";
import type { AnalyticsPyme, PrecioPagadoPendientes, ViajeExtremo } from "@/lib/types-pyme";
import {
  RANGOS,
  cancelacionPct,
  comparar,
  duracion,
  fechaViaje,
  pendientes,
  periodo,
  plata,
  puntualidadPct,
  saludo,
  textoAnterior,
  type Rango,
} from "@/lib/analytics-pyme";
import Aviso from "@/components/Aviso";
import Capsula from "@/components/ui/Capsula";
import Recibo, { Corte } from "@/components/ui/Recibo";
import Esqueleto from "@/components/ui/Esqueleto";
import Grafico, { VISTAS, introDe, notasDe, porUnidad, type Vista } from "@/components/analytics/Grafico";
import { useCelular } from "@/hooks/useCelular";
import { BarraArriba } from "@/components/celular/Barras";
import { Fila, Grupo } from "@/components/celular/Lista";
import { Chip, Chips } from "@/components/celular/Segmentado";

interface Datos {
  clave: string;
  actual: AnalyticsPyme;
  /** El período anterior completo (otra llamada): da la punteada y la duración promedio. */
  anterior: AnalyticsPyme | null;
}

export default function PanelPage() {
  const { profile } = useAuth();
  const { id: orgId, puede, loading: cargandoOrg } = useOrganizacion();
  const verAnalytics = puede("ANALYTICS");
  const router = useRouter();

  // Sin ANALYTICS, la entrada a la web es la primera sección que sí puede ver.
  useEffect(() => {
    if (cargandoOrg || verAnalytics) return;
    router.replace(puede("VER_VIAJES") ? "/viajes" : puede("CHOFERES") || puede("GESTIONAR_VIAJES") ? "/choferes" : "/equipo");
  }, [cargandoOrg, verAnalytics, puede, router]);
  const hoy = useMemo(() => hoyAR(), []);
  const [frase] = useState(() => saludo(profile?.nombre ?? "", new Date().getHours(), Math.random()));
  const montado = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const [rango, setRango] = useState<Rango>("mes");
  const [off, setOff] = useState(0);
  const [vista, setVista] = useState<Vista>("gasto");
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pagados, setPagados] = useState<PrecioPagadoPendientes | null>(null);
  const celular = useCelular();

  const P = periodo(rango, off, hoy);
  const clave = `${orgId}|${P.desde}|${P.hasta}|${P.agrupar}`;

  useEffect(() => {
    if (orgId == null || !verAnalytics) return;
    let vivo = true;
    (async () => {
      try {
        const actual = await apiPyme.analytics(orgId, { desde: P.desde ?? undefined, hasta: P.hasta, agrupar: P.agrupar });
        if (!vivo) return;
        setDatos({ clave, actual, anterior: null });
        setError(null);
        const pa = actual.periodo_anterior;
        if (pa) {
          const anterior = await apiPyme.analytics(orgId, { desde: pa.desde, hasta: pa.hasta, agrupar: P.agrupar }).catch(() => null);
          if (vivo) setDatos((d) => (d && d.clave === clave ? { ...d, anterior } : d));
        }
      } catch (e) {
        if (vivo) setError(e instanceof Error ? e.message : "No se pudo cargar el resumen.");
      }
    })();
    return () => {
      vivo = false;
    };
    // `clave` resume el período y la PyME.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, verAnalytics]);

  // Precio v2: viajes terminados sin el precio pagado cargado. Best-effort.
  const verViajes = puede("VER_VIAJES");
  useEffect(() => {
    if (orgId == null || !verViajes) return;
    apiPyme.preciosPagadosPendientes(orgId, 1, 3).then(setPagados).catch(() => {});
  }, [orgId, verViajes]);

  if (!verAnalytics) {
    return (
      <div className="fl-pantalla fl">
        <div className="fl-sin-permiso">
          <h1 className="fl-titulo" style={{ fontSize: 36 }}>
            No tenés acceso a Analytics
          </h1>
          <p className="fl-sub">Pedile al dueño de la PyME que te dé el permiso, desde Equipo.</p>
        </div>
      </div>
    );
  }

  const a = datos && datos.clave === clave ? datos.actual : null;
  const ant = datos && datos.clave === clave ? datos.anterior : null;
  const pa = a?.periodo_anterior ?? null;
  const vs = pa ? textoAnterior(pa.desde, pa.hasta) : null;
  const punt = a ? puntualidadPct(a.puntualidad) : null;
  const canc = a ? cancelacionPct(a.tasa_cancelacion) : null;
  const pend = a ? pendientes(a) : 0;
  const hayGrafico = rango !== "hoy";
  const por = porUnidad(P.agrupar);
  const vistas = VISTAS.map((v) => (v.id === "gasto" ? { ...v, label: `Gasto por ${por}` } : v));

  function elegirRango(r: Rango) {
    setRango(r);
    setOff(0);
  }

  if (celular) {
    const corto = (t: string | null | undefined | false) => (t ? t.replace(/ \([^)]*\)$/, "") : t);
    const mesCorto = P.label.split(" de ")[0];
    const titTotal = rango === "todo" ? "Gastaste en total" : rango === "mes" ? `Gastaste en ${mesCorto.toLowerCase()}` : `Gastaste · ${P.label}`;
    const cmpTotal = a ? comparar(a.total_gastado, pa?.total_gastado, plata, vs) : null;
    return (
      <div className="fl-pantalla fl an cel-pantalla">
        <BarraArriba
          logo
          titulo={profile?.nombre ? `Hola, ${profile.nombre}` : "Hola"}
          sub={profile?.organizacion?.nombre}
          accion={
            <Link href="/perfil" className="cel-arriba__avatar" aria-label="Tu perfil">
              {`${profile?.nombre?.[0] ?? ""}${profile?.apellido?.[0] ?? ""}`.toUpperCase()}
            </Link>
          }
        />
        <div className="cel-cuerpo cel-cuerpo--apretado">
          <div className="cel-an__periodo">
            {rango !== "todo" ? (
              <button type="button" className="an__flecha" aria-label="Período anterior" onClick={() => setOff((o) => o - 1)}>
                <ChevronLeft size={18} />
              </button>
            ) : (
              <span />
            )}
            <h2 className="fl-titulo cel-an__label">{P.label.replace(" de ", " ")}</h2>
            {rango !== "todo" ? (
              <button type="button" className="an__flecha" aria-label="Período siguiente" onClick={() => setOff((o) => o + 1)}>
                <ChevronRight size={18} />
              </button>
            ) : (
              <span />
            )}
          </div>
          <Capsula etiqueta="Período" items={RANGOS} activo={rango} onElegir={elegirRango} className="cel-seg--alto" />

          {error && <Aviso>{error}</Aviso>}
          {pagados && pagados.total > 0 && (
            <Aviso tipo="info" titulo="¿Cuánto le pagaste al chofer?">
              {pagados.total === 1 ? "Hay 1 viaje terminado" : `Hay ${pagados.total} viajes terminados`} sin el precio que pagaste:{" "}
              {pagados.viajes.map((v, i) => (
                <span key={v.id_viaje}>
                  {i > 0 && ", "}
                  <Link href={`/viajes/${v.id_viaje}`}>VJ-{v.id_viaje}</Link>
                </span>
              ))}
              {pagados.total > pagados.viajes.length ? " y más." : "."}
            </Aviso>
          )}

          <section className="cel-tarjeta cel-an__total">
            <span className="cel-an__total-tit">{titTotal}</span>
            {a ? <strong className="cel-an__total-num">{plata(a.total_gastado)}</strong> : <Esqueleto ancho="80%" alto={44} />}
            {cmpTotal ? (
              <>
                <span className={`cel-an__pastilla ${tono(cmpTotal, false)}`}>{corto(cmpTotal)}</span>
                {vs && <span className="cel-an__nota">Comparado con {vs}</span>}
              </>
            ) : (
              <Esqueleto ancho="60%" />
            )}
          </section>

          <div className="cel-an__kpis">
            <KpiCel titulo="Terminados" valor={a ? `${a.finalizados} de ${a.solicitados}` : null} detalle={a && corto(comparar(a.finalizados, pa?.finalizados, (v) => `${v} viajes`, vs))} subeBien />
            <KpiCel titulo="Pendientes" valor={a ? String(pend) : null} detalle={a && (pend ? "Todavía sin hacer" : "Nada pendiente")} neutro />
            <KpiCel titulo="Cancelación" valor={a ? (canc === null ? "—" : `${canc} %`) : null} detalle={a && corto(comparar(canc, cancelacionPct(pa?.tasa_cancelacion ?? null), (v) => `${v} %`, vs, "pp"))} />
            <KpiCel titulo="Costo promedio" valor={a ? (a.costo_promedio === null ? "—" : plata(a.costo_promedio)) : null} detalle={a && corto(comparar(a.costo_promedio, pa?.costo_promedio, plata, vs))} />
            <KpiCel titulo="Puntualidad" valor={a ? (punt === null ? "—" : `${punt} %`) : null} detalle={a && corto(comparar(punt, pa ? puntualidadPct(pa.puntualidad) : null, (v) => `${v} %`, vs, "pp"))} subeBien />
            <KpiCel
              titulo="Duración promedio"
              valor={a ? duracion(a.duracion_promedio_min) : null}
              detalle={a && (pa && !ant ? "Comparando…" : corto(comparar(a.duracion_promedio_min, ant?.duracion_promedio_min, duracion, vs)))}
              neutro
            />
          </div>

          {hayGrafico && (
            <section className="cel-tarjeta cel-an__graf">
              <h2 className="fl-titulo cel-an__graf-tit">{vistas.find((v) => v.id === vista)?.label}</h2>
              <Chips>
                {vistas.map((v) => (
                  <Chip key={v.id} activo={v.id === vista} onClick={() => setVista(v.id)}>
                    {v.label}
                  </Chip>
                ))}
              </Chips>
              <p className="cel-an__intro">{introDe(vista, P.agrupar)} Tocá una barra.</p>
              {a ? (
                <Grafico vista={vista} evolucion={a.evolucion} anterior={ant?.evolucion ?? null} agrupar={P.agrupar} rango={rango} ejeX={P.ejeX} hoy={hoy} />
              ) : (
                <Esqueleto alto={220} style={{ margin: "12px 0" }} />
              )}
              <ul className="an__notas cel-an__notas">
                {notasDe(vista, P.agrupar, pa !== null).map((n) => (
                  <li key={n.texto}>
                    <span className={`an__marca an__marca--${n.marca}`} aria-hidden="true" />
                    {n.texto}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <Grupo titulo="Viajes destacados">
            {(["caro", "barato"] as const).map((k) => {
              const e = k === "caro" ? a?.flete_mas_caro : a?.flete_mas_barato;
              const tit = k === "caro" ? "El más caro" : "El más barato";
              if (!a) return <Fila key={k} titulo={tit} sub={<Esqueleto ancho="70%" />} />;
              return (
                <Fila
                  key={k}
                  titulo={e ? `${tit} · ${plata(e.monto)}` : tit}
                  sub={
                    e
                      ? `${e.origen && e.destino ? `${e.origen} → ${e.destino} · ` : ""}${fechaViaje(e.fecha)}`
                      : "Todavía no hay viajes terminados"
                  }
                  href={e?.id_viaje ? `/viajes/${e.id_viaje}` : undefined}
                />
              );
            })}
          </Grupo>
        </div>
      </div>
    );
  }

  return (
    <div className="fl-pantalla fl an">
      <div className="fl-pagina">
        <header className="an__cabeza fl-entra">
          {/* La frase se elige al azar en cada visita: sólo se muestra en el cliente, para no chocar con el HTML del servidor. */}
          <h1 className="fl-titulo an__saludo">{montado ? frase : "\u00A0"}</h1>
          <p className="an__bajada">Esto es lo que pasó con tus viajes.</p>
          <div className="an__periodo">
            {rango !== "todo" && (
              <button type="button" className="an__flecha" aria-label="Período anterior" onClick={() => setOff((o) => o - 1)}>
                <ChevronLeft size={18} />
              </button>
            )}
            <h2 className="fl-titulo an__label">{P.label}</h2>
            {rango !== "todo" && (
              <button type="button" className="an__flecha" aria-label="Período siguiente" onClick={() => setOff((o) => o + 1)}>
                <ChevronRight size={18} />
              </button>
            )}
          </div>
          <Capsula etiqueta="Período" items={RANGOS} activo={rango} onElegir={elegirRango} ancho={80} />
        </header>

        {error && <Aviso>{error}</Aviso>}

        {pagados && pagados.total > 0 && (
          <Aviso tipo="info" titulo="¿Cuánto le pagaste al chofer?">
            {pagados.total === 1 ? "Hay 1 viaje terminado" : `Hay ${pagados.total} viajes terminados`} sin el precio que pagaste.
            Cargarlo nos ayuda a ajustar los estimados:{" "}
            {pagados.viajes.map((v, i) => (
              <span key={v.id_viaje}>
                {i > 0 && ", "}
                <Link href={`/viajes/${v.id_viaje}`}>VJ-{v.id_viaje}</Link>
              </span>
            ))}
            {pagados.total > pagados.viajes.length ? " y más." : "."}
          </Aviso>
        )}

        <Recibo className="an__recibo fl-entra" cuerpo="an__recibo-cuerpo">
          <div className="an__res-cabeza">
            <h2 className="fl-titulo an__res-titulo">Resumen · {P.label}</h2>
            <span className="an__vs">{vs ? `Comparado con ${vs}` : rango === "todo" ? "Desde que empezaste" : ""}</span>
          </div>
          <Corte />
          <div className="an__res">
            <div className="an__total">
              <span className="fl-etiqueta">Total gastado</span>
              {a ? <strong className="an__total-num">{plata(a.total_gastado)}</strong> : <Esqueleto ancho="80%" alto={56} />}
              {a ? <span className="an__cmp">{comparar(a.total_gastado, pa?.total_gastado, plata, vs)}</span> : <Esqueleto ancho="60%" />}
            </div>
            <div className="an__kpis">
              <Kpi titulo="Terminados" valor={a ? `${a.finalizados} de ${a.solicitados}` : null} detalle={a && comparar(a.finalizados, pa?.finalizados, (v) => `${v} viajes`, vs)} />
              <Kpi titulo="Cancelación" valor={a ? (canc === null ? "—" : `${canc} %`) : null} detalle={a && comparar(canc, cancelacionPct(pa?.tasa_cancelacion ?? null), (v) => `${v} %`, vs, "pp")} />
              <Kpi titulo="Pendientes" valor={a ? String(pend) : null} detalle={a && (pend ? "Pedidos para este período y todavía sin hacer" : "No queda nada pendiente")} neutro />
              <Kpi titulo="Costo promedio" valor={a ? (a.costo_promedio === null ? "—" : plata(a.costo_promedio)) : null} detalle={a && comparar(a.costo_promedio, pa?.costo_promedio, plata, vs)} />
              <Kpi titulo="Puntualidad" valor={a ? (punt === null ? "—" : `${punt} %`) : null} detalle={a && comparar(punt, pa ? puntualidadPct(pa.puntualidad) : null, (v) => `${v} %`, vs, "pp")} />
              <Kpi
                titulo="Duración promedio"
                valor={a ? duracion(a.duracion_promedio_min) : null}
                detalle={a && (pa && !ant ? "Comparando…" : comparar(a.duracion_promedio_min, ant?.duracion_promedio_min, duracion, vs))}
              />
            </div>
          </div>
          <Corte />
          <div className="an__extremos">
            <Extremo titulo="Viaje más caro" e={a?.flete_mas_caro} cargando={!a} />
            <Extremo titulo="Viaje más barato" e={a?.flete_mas_barato} cargando={!a} />
          </div>
        </Recibo>

        {hayGrafico && (
          <Recibo className="an__recibo an__recibo--graf fl-entra" cuerpo="an__graf-cuerpo">
            <div className="an__graf-cabeza">
              <h2 className="fl-titulo an__res-titulo">{vistas.find((v) => v.id === vista)?.label}</h2>
              <Capsula etiqueta="Gráfico" items={vistas} activo={vista} onElegir={setVista} ancho={196} />
            </div>
            <p className="an__intro">{introDe(vista, P.agrupar)}</p>
            {a ? (
              <Grafico vista={vista} evolucion={a.evolucion} anterior={ant?.evolucion ?? null} agrupar={P.agrupar} rango={rango} ejeX={P.ejeX} hoy={hoy} />
            ) : (
              <Esqueleto alto={340} style={{ margin: "20px 0" }} />
            )}
            <Corte />
            <span className="fl-etiqueta">Cómo leerlo</span>
            <ul className="an__notas">
              {notasDe(vista, P.agrupar, pa !== null).map((n) => (
                <li key={n.texto}>
                  <span className={`an__marca an__marca--${n.marca}`} aria-hidden="true" />
                  {n.texto}
                </li>
              ))}
            </ul>
          </Recibo>
        )}
      </div>
    </div>
  );
}

function Kpi({ titulo, valor, detalle, neutro }: { titulo: string; valor: string | null; detalle: string | null | undefined | false; neutro?: boolean }) {
  return (
    <div className="an__kpi">
      <div className="an__kpi-fila">
        <span className="an__kpi-titulo">{titulo}</span>
        {valor === null ? <Esqueleto ancho={110} alto={28} /> : <strong className="an__kpi-valor">{valor}</strong>}
      </div>
      {detalle ? <span className={neutro ? "an__kpi-det" : "an__cmp"}>{detalle}</span> : <Esqueleto ancho="70%" />}
    </div>
  );
}

function Extremo({ titulo, e, cargando }: { titulo: string; e: ViajeExtremo | null | undefined; cargando: boolean }) {
  return (
    <div className="an__extremo">
      <div className="an__kpi-fila">
        <span className="an__kpi-titulo">{titulo}</span>
        {cargando ? <Esqueleto ancho={120} alto={28} /> : <strong className="an__kpi-valor">{e ? plata(e.monto) : "—"}</strong>}
      </div>
      {cargando ? (
        <Esqueleto ancho="60%" />
      ) : !e ? (
        <span className="an__kpi-det">Todavía no hay viajes terminados</span>
      ) : (
        <>
          {/* Origen, destino e id vienen sólo con VER_VIAJES (o dueño). */}
          {e.origen && e.destino && (
            <span className="an__kpi-det">
              {e.origen} → {e.destino}
            </span>
          )}
          <span className="an__meta">
            {e.id_viaje ? (
              <Link href={`/viajes/${e.id_viaje}`}>VJ-{e.id_viaje}</Link>
            ) : null}
            {e.id_viaje ? " · " : ""}
            {fechaViaje(e.fecha)}
          </span>
        </>
      )}
    </div>
  );
}

/** Verde si el cambio es bueno, rojo si es malo. `subeBien`: más es mejor (terminados, puntualidad). */
function tono(texto: string, subeBien: boolean): string {
  if (texto.startsWith("↑")) return subeBien ? "is-bien" : "is-mal";
  if (texto.startsWith("↓")) return subeBien ? "is-mal" : "is-bien";
  return "is-igual";
}

/** Indicador del celu: tarjeta en una grilla de 2. */
function KpiCel({ titulo, valor, detalle, neutro, subeBien = false }: { titulo: string; valor: string | null; detalle: string | null | undefined | false; neutro?: boolean; subeBien?: boolean }) {
  return (
    <div className="cel-tarjeta cel-an__kpi">
      <span className="cel-an__kpi-tit">{titulo}</span>
      {valor === null ? <Esqueleto ancho="80%" alto={24} /> : <strong className="cel-an__kpi-valor">{valor}</strong>}
      {detalle ? <span className={`cel-an__kpi-det ${neutro ? "is-igual" : tono(detalle, subeBien)}`}>{detalle}</span> : <Esqueleto ancho="70%" />}
    </div>
  );
}

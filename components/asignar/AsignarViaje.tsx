"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check } from "lucide-react";
import Aviso from "@/components/Aviso";
import MapaRuta, { type LugarMapa, type ParadaMapa } from "@/components/MapaRuta";
import Capsula from "@/components/ui/Capsula";
import Info from "@/components/ui/Info";
import Interruptor from "@/components/ui/Interruptor";
import Recibo, { Corte } from "@/components/ui/Recibo";
import { hayEscalera } from "@/components/ParadasEditor";
import { apiPyme } from "@/lib/api-pyme";
import { codigoError, esStatus } from "@/lib/api";
import { armarDescripcion, diferencias, horaAR, horarioValido, textoHoras, textoSale } from "@/lib/asignar";
import { hoyAR } from "@/lib/series";
import { plata as formatARS } from "@/lib/analytics-pyme";
import type { Chofer, EstimacionPrecio, Lugar, ViajePyme } from "@/lib/types-pyme";
import {
  cuerpo,
  cuerpoEstimar,
  estadoDeViaje,
  estadoVacio,
  NOMBRE_PASO,
  notasListas,
  PASOS,
  paradaDeLugar,
  pasoListo,
  PREGUNTA,
  resumenCarga,
  type EstadoAsignar,
  type Paso,
  type Vista,
} from "./estado";
import { Calendario, HoraPicker, PasoCarga, PasoChofer, PasoNotas, PasoRecorrido, PasoServicio } from "./Pasos";

/**
 * La autoridad es el backend (`ANTICIPACION_MINIMA_MINUTOS`, default 60). Acá sólo se deshabilitan
 * los horarios que seguro va a rechazar; si la variable no está, sólo los pasados.
 */
const ANTICIPACION = Number(process.env.NEXT_PUBLIC_ANTICIPACION_MINIMA_MINUTOS ?? 0) || 0;

type Props =
  | { modo: "crear"; orgId: number; facturaAPorDefecto: boolean; suspendida: boolean }
  | { modo: "editar"; orgId: number; viaje: ViajePyme; suspendida: boolean };

/** El primer paso sin completar después de `desde` (o la nota final). */
function siguiente(e: EstadoAsignar, desde: Paso): Vista {
  const i = PASOS.indexOf(desde);
  for (const p of [...PASOS.slice(i + 1), ...PASOS.slice(0, i + 1)]) if (!pasoListo(e, p)) return p;
  return "notas";
}

export default function AsignarViaje(props: Props) {
  const router = useRouter();
  const { orgId, modo, suspendida } = props;
  const editar = modo === "editar";

  const [choferes, setChoferes] = useState<Chofer[] | null>(null);
  const [lugares, setLugares] = useState<Lugar[] | null>(null);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);

  const [e, setE] = useState<EstadoAsignar>(() =>
    props.modo === "editar" ? estadoDeViaje(props.viaje, []) : estadoVacio(props.facturaAPorDefecto)
  );
  /** El body con el que arrancó la edición, para mandar sólo lo que cambia. */
  const inicial = useRef<ReturnType<typeof cuerpo> | null>(null);
  const [vista, setVista] = useState<Vista>(editar ? "notas" : "chofer");
  const [abierta, setAbierta] = useState<number | null>(editar ? null : 0);

  /** Última cotización, con la clave del body que la pidió (así una respuesta vieja no pisa a la nueva). */
  const [cot, setCot] = useState<{ clave: string; precio: EstimacionPrecio | null; error: string | null } | null>(null);

  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [creado, setCreado] = useState<ViajePyme | null>(null);

  useEffect(() => {
    apiPyme
      .choferes(orgId)
      .then(setChoferes)
      .catch((err) => setErrorCarga(err instanceof Error ? err.message : "No se pudieron cargar los choferes"));
    apiPyme
      .lugares(orgId)
      .then((ls) => {
        setLugares(ls);
        // Editar: con los lugares ya se sabe qué paradas siguen vinculadas a un lugar.
        if (props.modo === "editar") {
          const est = estadoDeViaje(props.viaje, ls);
          setE(est);
          inicial.current = cuerpo(est, "editar");
        }
      })
      .catch(() => {
        setLugares([]);
        if (props.modo === "editar") inicial.current = cuerpo(estadoDeViaje(props.viaje, []), "editar");
      });
    // Las props no cambian durante la pantalla.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId]);

  /** Cambia el estado y, si el paso `paso` quedó completo estando en él, avanza al siguiente. */
  function cambiar(cambio: Partial<EstadoAsignar>, paso?: Paso) {
    const nuevo = { ...e, ...cambio };
    setE(nuevo);
    setError(null);
    if (paso && vista === paso && pasoListo(nuevo, paso)) setVista(siguiente(nuevo, paso));
  }

  // ── Precio (lo calcula el back) ──
  const cuerpoPrecio = useMemo(() => cuerpoEstimar(e), [e]);
  const clavePrecio = cuerpoPrecio ? JSON.stringify(cuerpoPrecio) : null;
  useEffect(() => {
    if (!clavePrecio) return;
    let vivo = true;
    const t = setTimeout(() => {
      apiPyme
        .estimarPrecio(orgId, JSON.parse(clavePrecio))
        .then((p) => vivo && setCot({ clave: clavePrecio, precio: p, error: null }))
        .catch((err) => {
          if (vivo)
            setCot({ clave: clavePrecio, precio: null, error: err instanceof Error ? err.message : "No se pudo estimar el precio" });
        });
    }, 450);
    return () => {
      vivo = false;
      clearTimeout(t);
    };
  }, [clavePrecio, orgId]);
  const vigente = clavePrecio && cot?.clave === clavePrecio ? cot : null;
  const precio = vigente?.precio ?? null;
  const errorPrecio = vigente?.error ?? null;
  const cotizando = !!clavePrecio && !vigente;

  // ── Derivados ──
  const chofer = choferes?.find((c) => c.id_conductor === e.chofer) ?? null;
  const nombreChofer = chofer
    ? `${chofer.nombre} ${chofer.apellido}`
    : props.modo === "editar" && props.viaje.conductor
      ? `${props.viaje.conductor.nombre} ${props.viaje.conductor.apellido}`
      : "";
  const hoy = hoyAR();
  const ahora = new Date();
  const valido = (f: string, h: number, m: number) => horarioValido(f, h, m, ahora, ANTICIPACION);
  const escalera = hayEscalera(e.paradas);
  const listos = PASOS.filter((p) => pasoListo(e, p));
  const notasOk = notasListas(e);
  const completo = listos.length === PASOS.length && notasOk;
  const largoDescripcion = armarDescripcion(e.queEs, e.indicaciones).length;

  const paradasMapa: ParadaMapa[] = e.paradas
    .filter((p) => p.lat != null && p.lng != null)
    .map((p, i) => ({ orden: i + 1, direccion: p.direccion, latitud: p.lat, longitud: p.lng, etiqueta: p.nombreLugar ?? p.direccion }));
  const lugaresMapa: LugarMapa[] = (lugares ?? []).map((l) => ({ id: l.id_lugar, nombre: l.nombre, lat: l.lat, lng: l.lng }));
  const est = precio?.estimado;

  /** Tocar un lugar del mapa: llena la parada abierta, o la primera vacía. */
  function lugarDelMapa(id: number) {
    const l = lugares?.find((x) => x.id_lugar === id);
    if (!l || suspendida) return;
    const vacia = e.paradas.findIndex((p) => p.id_lugar == null && p.lat == null);
    const i = abierta ?? (vacia >= 0 ? vacia : null);
    if (i == null) return;
    const ps = e.paradas.map((p, k) => (k === i ? paradaDeLugar(l, i === 0 ? "CARGA" : "DESCARGA", p.id) : p));
    const prox = ps.findIndex((p) => p.id_lugar == null && p.lat == null);
    setAbierta(prox >= 0 ? prox : null);
    setVista("recorrido");
    cambiar({ paradas: ps }, prox < 0 ? "recorrido" : undefined);
  }

  // ── Enviar ──
  async function enviar() {
    if (!completo || enviando || suspendida) return;
    setEnviando(true);
    setError(null);
    try {
      if (props.modo === "crear") {
        const v = await apiPyme.crearViaje(orgId, { id_conductor: e.chofer!, ...cuerpo(e, "crear") });
        setCreado(v);
      } else {
        const ahoraBody = cuerpo(e, "editar");
        const cambios = inicial.current ? diferencias(inicial.current, ahoraBody) : ahoraBody;
        if (Object.keys(cambios).length === 0) {
          setError("No cambiaste nada.");
          return;
        }
        await apiPyme.editarViaje(orgId, props.viaje.id_viaje, cambios);
        router.push(`/viajes/${props.viaje.id_viaje}`);
      }
    } catch (err) {
      if (codigoError(err) === "PYME_SUSPENDIDA") setError("Tu PyME está suspendida: por ahora no podés asignar ni editar viajes.");
      else if (editar && esStatus(err, 409))
        setError("El viaje cambió de estado mientras lo editabas. Volvé al detalle, recargalo y probá de nuevo.");
      else setError(err instanceof Error ? err.message : "No se pudo guardar el viaje");
    } finally {
      setEnviando(false);
    }
  }

  if (creado) {
    return (
      <div className="fl fl-pantalla as">
        <div className="as__hecho fl-imprime">
          <Recibo cuerpo="as-hecho">
            <span className="as-hecho__ok">
              <Check size={22} />
            </span>
            <h1 className="fl-titulo">Viaje asignado</h1>
            <p className="fl-sub">
              Le avisamos a {creado.conductor?.nombre ?? "tu chofer"}. Cuando lo confirme con su vehículo, queda listo.
            </p>
            <Corte />
            <div className="as-hecho__datos">
              <span className="fl-etiqueta">N.º de viaje</span>
              <strong>VJ-{creado.id_viaje}</strong>
            </div>
            <div className="as-hecho__acciones">
              <Link href={`/viajes/${creado.id_viaje}`} className="fl-btn fl-btn--principal">
                Ver el viaje
              </Link>
              <button
                type="button"
                className="fl-btn fl-btn--secundario"
                onClick={() => {
                  setCreado(null);
                  setE(estadoVacio(e.facturaA));
                  setVista("chofer");
                  setAbierta(0);
                }}
              >
                Asignar otro
              </button>
            </div>
          </Recibo>
        </div>
      </div>
    );
  }

  const itemsPasos = PASOS.map((p) => ({
    id: p,
    label: NOMBRE_PASO[p],
    extra: <span className={`as-paso__punto${pasoListo(e, p) ? " is-listo" : ""}`} aria-hidden="true" />,
    ariaLabel: `${NOMBRE_PASO[p]}${pasoListo(e, p) ? " (listo)" : ""}`,
  }));
  const anterior = vista === "notas" ? "carga" : PASOS[PASOS.indexOf(vista) - 1];
  const faltan = [...PASOS.filter((p) => !pasoListo(e, p)).map((p) => NOMBRE_PASO[p]), ...(notasOk ? [] : ["Para qué es e indicaciones"])];

  const linea = (p: Vista, etiqueta: string, valor: string, vacio = "—") => (
    <button type="button" className={`as-linea${vista === p ? " is-actual" : ""}`} onClick={() => setVista(p)}>
      <span className="fl-etiqueta">{etiqueta}</span>
      <span className={`as-linea__valor${valor ? "" : " is-vacio"}`}>{valor || vacio}</span>
    </button>
  );
  const servicioTxt =
    e.servicio && e.ayudantes != null
      ? `${e.servicio === "EQUIPO" ? "Equipo" : e.servicio === "CAMION" ? "Camión" : "Liviano"} · ${
          e.ayudantes === 0 ? "sin ayudante" : e.ayudantes === 1 ? "1 ayudante" : `${e.ayudantes} ayudantes`
        }`
      : "";
  const recorridoTxt = e.paradas
    .filter((p) => p.lat != null)
    .map((p) => p.nombreLugar ?? p.direccion)
    .join(" → ");

  return (
    <div className="fl fl-pantalla as">
      <div className="as__izq">
        <div className="as__cabeza">
          {editar && props.modo === "editar" && (
            <Link href={`/viajes/${props.viaje.id_viaje}`} className="as__volver" aria-label="Volver al viaje">
              <ArrowLeft size={16} />
            </Link>
          )}
          <h1 className="fl-titulo as__titulo">{props.modo === "editar" ? `Editar VJ-${props.viaje.id_viaje}` : "Asignar un viaje"}</h1>
          {props.modo === "editar" && props.viaje.estado === "CONFIRMADO" && (
            <span className="as__confirmado">
              Ya confirmado: si guardás, lo confirma de nuevo
              <Info>El chofer ya lo confirmó. Si guardás cambios, el viaje vuelve a «Asignado» y tiene que confirmarlo otra vez.</Info>
            </span>
          )}
        </div>

        {suspendida && (
          <Aviso tipo="warn">Tu PyME está suspendida: podés ver todo, pero no asignar ni editar viajes hasta regularizar el plan.</Aviso>
        )}
        {errorCarga && <Aviso>{errorCarga}</Aviso>}
        {props.modo === "editar" && !props.viaje.motivo && (
          <Aviso tipo="warn">Este viaje es anterior al motivo obligatorio: completá «Para qué es» para poder guardar.</Aviso>
        )}

        <Capsula
          etiqueta="Pasos"
          items={itemsPasos}
          activo={vista === "notas" ? null : vista}
          onElegir={(p) => setVista(p)}
          className="as__pasos"
        />

        <section className="as-tarjeta fl-tarjeta" aria-live="polite">
          <h2 className="as-tarjeta__preg">{PREGUNTA[vista]}</h2>
          {vista !== "chofer" && (
            <button type="button" className="as-tarjeta__ant" onClick={() => setVista(anterior)}>
              ← Anterior
            </button>
          )}
          <div className="as-tarjeta__cuerpo fl-desliza" key={vista}>
            {vista === "chofer" && (
              <PasoChofer choferes={choferes} elegido={e.chofer} fijo={editar} onElegir={(id) => cambiar({ chofer: id }, "chofer")} />
            )}
            {vista === "cuando" && (
              <div className="as-cuando">
                <Calendario
                  fecha={e.fecha}
                  hoy={hoy}
                  habilitado={(f) => f >= hoy && valido(f, 23, 45)}
                  onElegir={(f) => {
                    const sigue = e.hora != null && e.minuto != null && valido(f, e.hora, e.minuto);
                    cambiar(sigue ? { fecha: f } : { fecha: f, hora: null, minuto: null }, "cuando");
                  }}
                />
                {e.fecha ? (
                  <HoraPicker
                    hora={e.hora}
                    minuto={e.minuto}
                    valido={(h, m) => valido(e.fecha!, h, m)}
                    onHora={(h) => {
                      const m = [0, 15, 30, 45].find((x) => valido(e.fecha!, h, x)) ?? 0;
                      // La hora sola no avanza: quedan a la vista los cuartos.
                      cambiar({ hora: h, minuto: m });
                    }}
                    onMinuto={(m) => cambiar({ minuto: m }, "cuando")}
                  />
                ) : (
                  <p className="as-nota">Elegí el día y después la hora.</p>
                )}
                {e.fecha && e.hora != null && (
                  <button type="button" className="fl-btn fl-btn--texto" onClick={() => setVista(siguiente(e, "cuando"))}>
                    Listo, seguir →
                  </button>
                )}
              </div>
            )}
            {vista === "recorrido" && (
              <PasoRecorrido
                paradas={e.paradas}
                lugares={lugares}
                abierta={abierta}
                setAbierta={setAbierta}
                bloqueado={suspendida}
                onCambiar={(ps, completoRec) => cambiar({ paradas: ps }, completoRec ? "recorrido" : undefined)}
              />
            )}
            {vista === "servicio" && (
              <PasoServicio
                servicio={e.servicio}
                ayudantes={e.ayudantes}
                escalera={escalera}
                onServicio={(s) => {
                  // EQUIPO va con 2; al salir de EQUIPO no puede quedar en 2.
                  const ay = s === "EQUIPO" ? 2 : e.ayudantes === 2 ? null : e.ayudantes;
                  cambiar({ servicio: s, ayudantes: escalera && ay === 0 ? null : ay }, "servicio");
                }}
                onAyudantes={(n) => cambiar({ ayudantes: n }, "servicio")}
              />
            )}
            {vista === "carga" && (
              <PasoCarga
                queEs={e.queEs}
                bultos={e.bultos}
                peso={e.peso}
                pesoOtro={e.pesoOtro}
                cuidados={e.cuidados}
                onCambiar={(c) => cambiar(c)}
                onCuidados={(c) => cambiar({ cuidados: c, cargaVista: true }, "carga")}
                onSaltear={() => cambiar({ cargaVista: true }, "carga")}
              />
            )}
            {vista === "notas" && (
              <PasoNotas
                motivo={e.motivo}
                indicaciones={e.indicaciones}
                largoDescripcion={largoDescripcion}
                onCambiar={(c) => cambiar(c)}
              />
            )}
          </div>
        </section>

        <Recibo className="as-recibo" cuerpo="as-recibo__cuerpo">
          <div className="as-recibo__grilla">
            {linea("chofer", "Chofer", nombreChofer)}
            {linea("cuando", "Sale", e.fecha && e.hora != null && e.minuto != null ? textoSale(e.fecha, e.hora, e.minuto) : "")}
            <div className="as-linea is-fija">
              <span className="fl-etiqueta">Llegada estimada</span>
              <span className={`as-linea__valor${est?.fin_estimado ? "" : " is-vacio"}`}>
                {est?.fin_estimado ? `Llega ${horaAR(est.fin_estimado)} · ${textoHoras(est.total_horas)}` : "—"}
              </span>
            </div>
            {linea("recorrido", "Recorrido", recorridoTxt)}
            {linea("servicio", "Servicio", servicioTxt)}
            {linea("carga", "Carga", resumenCarga(e), e.cargaVista ? "Sin datos" : "Opcional")}
          </div>
          <Corte />
          <div className="as-recibo__pie">
            <div className="as-precio">
              <span className="fl-etiqueta as-etq">
                Precio estimado de Fleter
                <Info>
                  Lo calcula Fleter con el recorrido, el horario y el servicio. Es una estimación: el precio final sale del
                  viaje real.
                </Info>
              </span>
              {cotizando ? (
                <>
                  <span className="fl-esq" style={{ width: 140, height: 30 }} />
                  <span className="fl-esq" style={{ width: 120, height: 12 }} />
                </>
              ) : precio ? (
                <>
                  <strong className="as-precio__total fl-imprime">{formatARS(precio.total)}</strong>
                  <span className="as-precio__rango">
                    {formatARS(precio.bajo)} a {formatARS(precio.alto)}
                  </span>
                  <span className="as-precio__detalle">
                    {[est?.distancia_km != null ? `${Math.round(est.distancia_km)} km` : "", servicioTxt]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </>
              ) : (
                <span className="as-precio__vacio">{errorPrecio ?? "Completá chofer, día, recorrido y servicio."}</span>
              )}
            </div>
            <div className="as-factura">
              <span>Factura A</span>
              <Info>Si la necesitás, el precio incluye el IVA discriminado.</Info>
              <Interruptor activo={e.facturaA} etiqueta="Factura A" onCambiar={(v) => cambiar({ facturaA: v })} />
            </div>
            <button
              type="button"
              className="fl-btn fl-btn--principal fl-btn--grande as-enviar"
              disabled={!completo || enviando || suspendida}
              onClick={enviar}
            >
              {enviando
                ? editar
                  ? "Guardando…"
                  : "Asignando…"
                : editar
                  ? "Guardar cambios"
                  : chofer
                    ? `Asignar viaje a ${chofer.nombre}`
                    : "Asignar viaje"}
            </button>
          </div>
          {!completo && !suspendida && <p className="as-falta">Falta: {faltan.join(", ")}.</p>}
          {error && (
            <p className="fl-error as-error" role="alert">
              {error}
            </p>
          )}
        </Recibo>
      </div>

      <div className="as__mapa">
        <MapaRuta
          paradas={paradasMapa}
          textoVacio=""
          lugares={lugaresMapa}
          onLugar={lugarDelMapa}
          encuadrarLugares
        />
        <span className="as-pista">
          {est?.distancia_km != null
            ? `${Math.round(est.distancia_km)} km por calle · ${textoHoras(est.total_horas)}`
            : vista === "recorrido"
              ? "Elegí el origen en la lista o tocá uno de tus lugares"
              : paradasMapa.length >= 2
                ? "Calculando el recorrido…"
                : "Tus lugares guardados"}
        </span>
        {est?.inicio_estimado && est.fin_estimado && (
          <div className="as-horario fl-imprime">
            <div>
              <span className="fl-etiqueta">Sale</span>
              <strong>{horaAR(est.inicio_estimado)}</strong>
            </div>
            <span className="as-horario__linea" aria-hidden="true" />
            <div>
              <span className="fl-etiqueta">Llega</span>
              <strong className="is-naranja">{horaAR(est.fin_estimado)}</strong>
            </div>
            <div className="as-horario__dur">
              <span className="fl-etiqueta">Duración</span>
              <strong>
                {textoHoras(est.total_horas)}
                {est.distancia_km != null ? ` · ${Math.round(est.distancia_km)} km` : ""}
              </strong>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

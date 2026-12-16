"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import Aviso from "@/components/Aviso";
import Capsula from "@/components/ui/Capsula";
import Info from "@/components/ui/Info";
import Interruptor from "@/components/ui/Interruptor";
import Recibo, { Corte } from "@/components/ui/Recibo";
import { hayEscalera, paradasAEnvio } from "@/components/ParadasEditor";
import { apiPyme } from "@/lib/api-pyme";
import { codigoError } from "@/lib/api";
import { plata } from "@/lib/analytics-pyme";
import { armarDescripcion, fechaHoraAR, horarioValido, textoSale } from "@/lib/asignar";
import { DIAS, describirRecurrencia, fechasDeSerie, fmtFechaCorta, hoyAR, sumarDias, VENTANA_MAX_DIAS, type Repeticion } from "@/lib/series";
import type { Chofer, EstimacionPrecio, Lugar, SerieCreada, SerieNueva } from "@/lib/types-pyme";
import { declarados, estadoVacio, NOMBRE_PASO, notasListas, PASOS, paradaDeLugar, pasoListo, resumenCarga, type EstadoAsignar, type Paso, type Vista } from "./estado";
import MapaAsignar from "./MapaAsignar";
import { PasosCelular } from "./AsignarCelular";
import { useRouter } from "next/navigation";
import { useCelular } from "@/hooks/useCelular";
import { Fila, Grupo } from "@/components/celular/Lista";
import { HoraPicker, PasoCarga, PasoChofer, PasoNotas, PasoRecorrido, PasoServicio } from "./Pasos";

const ANTICIPACION = Number(process.env.NEXT_PUBLIC_ANTICIPACION_MINIMA_MINUTOS ?? 0) || 0;

const PREGUNTA: Record<Vista, string> = {
  chofer: "¿Quién lo lleva?",
  cuando: "¿Qué días y a qué hora?",
  recorrido: "¿De dónde a dónde?",
  servicio: "¿Qué vehículo?",
  carga: "¿Qué llevás?",
  notas: "¿Algo para el chofer?",
};
const NOMBRE: Record<Paso, string> = { ...NOMBRE_PASO, cuando: "Días y hora" };
const MOTIVO_SALTEADA: Record<string, string> = { PASADA: "ya pasó", SIN_ANTICIPACION: "sin la anticipación mínima" };
const DIAS_CORTOS = ["L", "M", "M", "J", "V", "S", "D"];
const INICIAL_DIA = ["D", "L", "M", "M", "J", "V", "S"];

const PASOS_CEL = ["recorrido", "servicio", "chofer", "cuando", "detalles"] as const;
type PasoCel = (typeof PASOS_CEL)[number] | "revisar";
const PREGUNTA_CEL: Record<PasoCel, string> = {
  recorrido: "¿De dónde a dónde?",
  servicio: "¿Qué vehículo?",
  chofer: "¿Quién lo lleva?",
  cuando: "¿Qué días y a qué hora?",
  detalles: "Detalles para el chofer",
  revisar: "Revisá la serie",
};

interface Resultado {
  creadas: SerieCreada[];
  /** Con días del mes se crea una serie por día: las que fallaron, con el motivo. */
  fallidas: { dia: number; error: string }[];
}

/**
 * Programar una serie: la pantalla de asignar con línea de pasos y "Días y hora" con días de la
 * semana (una serie DIAS_SEMANA) o días del mes (una serie MENSUAL por día, una tras otra).
 */
export default function ProgramarSerie({ orgId, facturaAPorDefecto, suspendida }: { orgId: number; facturaAPorDefecto: boolean; suspendida: boolean }) {
  const [choferes, setChoferes] = useState<Chofer[] | null>(null);
  const [lugares, setLugares] = useState<Lugar[] | null>(null);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [e, setE] = useState<EstadoAsignar>(() => estadoVacio(facturaAPorDefecto));
  const [rep, setRep] = useState<Repeticion>({ tipo: "semana", dias: [] });
  const [vista, setVista] = useState<Vista>("chofer");
  const [abierta, setAbierta] = useState<number | null>(0);
  const [cot, setCot] = useState<{ clave: string; precio: EstimacionPrecio | null; error: string | null } | null>(null);
  const [creando, setCreando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const router = useRouter();
  const celular = useCelular();
  const [pasoCel, setPasoCel] = useState<PasoCel>("recorrido");

  useEffect(() => {
    apiPyme
      .choferes(orgId)
      .then(setChoferes)
      .catch((err) => setErrorCarga(err instanceof Error ? err.message : "No se pudieron cargar los choferes"));
    apiPyme.lugares(orgId).then(setLugares).catch(() => setLugares([]));
  }, [orgId]);

  // ── Fechas ──
  const hoy = hoyAR();
  const hasta = sumarDias(hoy, VENTANA_MAX_DIAS);
  const ahora = new Date();
  const horaOk = e.hora != null && e.minuto != null;
  /** Las fechas de la vista previa, sin las que el back va a saltear (pasadas o sin anticipación). */
  const fechas = useMemo(
    () =>
      rep.dias.length === 0
        ? []
        : fechasDeSerie(rep, hoy, hasta).filter((f) => !horaOk || horarioValido(f, e.hora!, e.minuto!, ahora, ANTICIPACION)),
    // `ahora` cambia en cada render; alcanza con la fecha de hoy.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rep, hoy, hasta, horaOk, e.hora, e.minuto]
  );
  const conViaje = new Set(fechas);

  const listo = (p: Paso, est = e, r = rep) => (p === "cuando" ? r.dias.length > 0 && est.hora != null && est.minuto != null : pasoListo(est, p));
  const siguiente = (est: EstadoAsignar, r: Repeticion, desde: Paso): Vista => {
    const i = PASOS.indexOf(desde);
    for (const p of [...PASOS.slice(i + 1), ...PASOS.slice(0, i + 1)]) if (!listo(p, est, r)) return p;
    return "notas";
  };
  function cambiar(cambio: Partial<EstadoAsignar>, paso?: Paso, r: Repeticion = rep) {
    const nuevo = { ...e, ...cambio };
    setE(nuevo);
    setError(null);
    if (paso && vista === paso && listo(paso, nuevo, r)) setVista(siguiente(nuevo, r, paso));
  }

  // ── Precio por viaje: estimar-precio con la primera fecha ──
  const primera = fechas[0] ?? null;
  const clave =
    e.chofer != null && primera && horaOk && listo("recorrido") && listo("servicio")
      ? JSON.stringify({
          ...declarados(e, "crear"),
          paradas: paradasAEnvio(e.paradas),
          fecha_programada: fechaHoraAR(primera, e.hora!, e.minuto!),
        })
      : null;
  useEffect(() => {
    if (!clave) return;
    let vivo = true;
    const t = setTimeout(() => {
      apiPyme
        .estimarPrecio(orgId, JSON.parse(clave))
        .then((p) => vivo && setCot({ clave, precio: p, error: null }))
        .catch((err) => vivo && setCot({ clave, precio: null, error: err instanceof Error ? err.message : "No se pudo estimar el precio" }));
    }, 450);
    return () => {
      vivo = false;
      clearTimeout(t);
    };
  }, [clave, orgId]);
  const vigente = clave && cot?.clave === clave ? cot : null;
  const precio = vigente?.precio ?? null;
  const cotizando = !!clave && !vigente;

  const chofer = choferes?.find((c) => c.id_conductor === e.chofer) ?? null;
  const notasOk = notasListas(e);
  const completo = PASOS.every((p) => listo(p)) && notasOk && fechas.length > 0;
  const hhmm = horaOk ? `${String(e.hora).padStart(2, "0")}:${String(e.minuto).padStart(2, "0")}` : "";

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

  async function crear() {
    if (!completo || creando || suspendida) return;
    setCreando(true);
    setError(null);
    const base: Omit<SerieNueva, "frecuencia"> = {
      ...declarados(e, "crear"),
      id_conductor: e.chofer!,
      hora: hhmm,
      fecha_desde: hoy,
      fecha_hasta: hasta,
      paradas: paradasAEnvio(e.paradas),
      motivo: e.motivo.trim(),
      descripcion: armarDescripcion(e.queEs, e.indicaciones),
    };
    const motivoError = (err: unknown) =>
      codigoError(err) === "PYME_SUSPENDIDA"
        ? "Tu PyME está suspendida: por ahora no podés programar series."
        : err instanceof Error
          ? err.message
          : "No se pudo crear la serie";
    try {
      if (rep.tipo === "semana") {
        const s = await apiPyme.crearSerie(orgId, { ...base, frecuencia: "DIAS_SEMANA", dias_semana: [...rep.dias].sort((a, b) => a - b) });
        setResultado({ creadas: [s], fallidas: [] });
        return;
      }
      // El back acepta un solo `dia_mes`: una serie por día, una tras otra (cada una tarda 3 a 4 s).
      const creadas: SerieCreada[] = [];
      const fallidas: Resultado["fallidas"] = [];
      for (const dia of [...rep.dias].sort((a, b) => a - b)) {
        try {
          creadas.push(await apiPyme.crearSerie(orgId, { ...base, frecuencia: "MENSUAL", dia_mes: dia }));
        } catch (err) {
          fallidas.push({ dia, error: motivoError(err) });
        }
      }
      if (creadas.length === 0) setError(`No se pudo crear ninguna serie: ${fallidas.map((f) => `día ${f.dia}: ${f.error}`).join("; ")}`);
      else setResultado({ creadas, fallidas });
    } catch (err) {
      setError(motivoError(err));
    } finally {
      setCreando(false);
    }
  }

  if (resultado) return <SerieHecha resultado={resultado} onOtra={() => { setResultado(null); setE(estadoVacio(e.facturaA)); setRep({ tipo: "semana", dias: [] }); setVista("chofer"); setPasoCel("recorrido"); setAbierta(0); }} />;

  const anterior: Paso = vista === "notas" ? "carga" : PASOS[Math.max(0, PASOS.indexOf(vista) - 1)];
  const faltan = [...PASOS.filter((p) => !listo(p)).map((p) => NOMBRE[p]), ...(notasOk ? [] : ["Para qué es e indicaciones"])];
  const seRepite = rep.dias.length && hhmm
    ? rep.tipo === "semana"
      ? describirRecurrencia({ frecuencia: "DIAS_SEMANA", dias_semana: rep.dias, hora: hhmm })
      : `${rep.dias.length === 1 ? "El día" : "Los días"} ${[...rep.dias].sort((a, b) => a - b).join(", ")} de cada mes a las ${hhmm}`
    : "";
  const linea = (p: Vista, etiqueta: string, valor: string, vacio = "—") => (
    <button type="button" className={`as-linea${vista === p ? " is-actual" : ""}`} onClick={() => setVista(p)}>
      <span className="fl-etiqueta">{etiqueta}</span>
      <span className={`as-linea__valor${valor ? "" : " is-vacio"}`}>{valor || vacio}</span>
    </button>
  );
  const servicioTxt =
    e.servicio && e.ayudantes != null
      ? `${e.servicio === "EQUIPO" ? "Equipo" : e.servicio === "CAMION" ? "Camión" : "Liviano"} · ${e.ayudantes === 0 ? "sin ayudante" : e.ayudantes === 1 ? "1 ayudante" : `${e.ayudantes} ayudantes`}`
      : "";
  const tira = Array.from({ length: VENTANA_MAX_DIAS + 1 }, (_, i) => sumarDias(hoy, i));
  const pasoCuando = (
              <div className="as-cuando">
                <Capsula
                  etiqueta="Cómo se repite"
                  rol="radiogroup"
                  ancho={180}
                  activo={rep.tipo}
                  onElegir={(t) => setRep({ tipo: t, dias: [] })}
                  items={[
                    { id: "semana", label: "Días de la semana" },
                    { id: "mes", label: "Días del mes" },
                  ]}
                  className="as-rep"
                />
                {rep.tipo === "semana" ? (
                  <div className="as-dias7" role="group" aria-label="Días de la semana">
                    {DIAS_CORTOS.map((d, i) => {
                      const n = i + 1;
                      const on = rep.dias.includes(n);
                      return (
                        <button key={n} type="button" className={`as-dia${on ? " is-on" : ""}`} aria-pressed={on} aria-label={DIAS.find((x) => x.n === n)?.nombre ?? d} onClick={() => setRep({ tipo: "semana", dias: on ? rep.dias.filter((x) => x !== n) : [...rep.dias, n] })}>
                          {d}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="as-dias31" role="group" aria-label="Días del mes">
                    {Array.from({ length: 31 }, (_, i) => i + 1).map((n) => {
                      const on = rep.dias.includes(n);
                      return (
                        <button key={n} type="button" className={`as-dia as-dia--mes${on ? " is-on" : ""}`} aria-pressed={on} onClick={() => setRep({ tipo: "mes", dias: on ? rep.dias.filter((x) => x !== n) : [...rep.dias, n] })}>
                          {n}
                        </button>
                      );
                    })}
                  </div>
                )}
                {rep.dias.length > 0 && (
                  <p className="as-cuenta">
                    {fechas.length === 0
                      ? "Con esos días no entra ningún viaje en los próximos 30 días."
                      : `Se ${fechas.length === 1 ? "crea 1 viaje" : `crean ${fechas.length} viajes`}: del ${textoSale(fechas[0], 0, 0).split(" · ")[0]} al ${textoSale(fechas[fechas.length - 1], 0, 0).split(" · ")[0]}`}
                    <Info>
                      Se crean los viajes de los próximos 30 días, todos al mismo chofer, que los confirma uno por uno. Cada viaje se puede
                      cambiar por separado y la serie no se renueva sola.
                      {rep.tipo === "mes" && " Con días del mes se crea una serie por cada día elegido."}
                    </Info>
                  </p>
                )}
                <HoraPicker
                  titulo="¿A qué hora sale cada viaje?"
                  hora={e.hora}
                  minuto={e.minuto}
                  valido={() => true}
                  onHora={(h) => cambiar({ hora: h, minuto: e.minuto ?? 0 })}
                  onMinuto={(m) => cambiar({ minuto: m }, "cuando")}
                />
              </div>
  );
  const tiraDias = (
          <div className="as-tira">
            <div className="as-tira__cabeza">
              <span className="fl-etiqueta">Los próximos 30 días</span>
              {fechas.length > 0 && <span className="as-tira__n">{fechas.length} {fechas.length === 1 ? "viaje" : "viajes"}</span>}
            </div>
            <div className="as-tira__dias" aria-hidden="true">
              {tira.map((f) => {
                const [y, m, d] = f.split("-").map(Number);
                const dow = new Date(Date.UTC(y, m - 1, d, 12)).getUTCDay();
                return (
                  <span key={f} className={`as-tira__dia${conViaje.has(f) ? " is-on" : ""}`}>
                    <small>{INICIAL_DIA[dow]}</small>
                    {d}
                  </span>
                );
              })}
            </div>
          </div>
  );
  const recorridoTxt = e.paradas.filter((p) => p.lat != null).map((p) => p.nombreLugar ?? p.direccion).join(" → ");

  if (celular) {
    const listoCel = (p: PasoCel): boolean => (p === "revisar" ? completo : p === "detalles" ? notasOk : listo(p));
    const iCel = pasoCel === "revisar" ? -1 : PASOS_CEL.indexOf(pasoCel);
    const seguir = () => {
      if (pasoCel === "detalles" && !e.cargaVista) setE({ ...e, cargaVista: true });
      setPasoCel(PASOS_CEL.slice(iCel + 1).find((p) => !listoCel(p)) ?? "revisar");
    };
    return (
      <PasosCelular
        titulo="Programar una serie"
        onSalir={() => router.back()}
        mapa={<MapaAsignar paradas={e.paradas} lugares={lugares} estimado={precio?.estimado} enRecorrido={pasoCel === "recorrido"} onLugar={lugarDelMapa} />}
        n={pasoCel === "revisar" ? null : iCel + 1}
        total={PASOS_CEL.length}
        pregunta={PREGUNTA_CEL[pasoCel]}
        onAnterior={pasoCel === "revisar" ? () => setPasoCel("detalles") : iCel > 0 ? () => setPasoCel(PASOS_CEL[iCel - 1]) : undefined}
        claveCuerpo={pasoCel}
        arriba={
          <>
            {suspendida && <Aviso tipo="warn">Tu PyME está suspendida: no podés programar series hasta regularizar el plan.</Aviso>}
            {errorCarga && <Aviso>{errorCarga}</Aviso>}
          </>
        }
        pie={
          pasoCel === "revisar" ? (
            <button type="button" className="fl-btn fl-btn--principal" disabled={!completo || creando || suspendida} onClick={crear}>
              {creando ? "Creando…" : `Crear la serie${fechas.length ? ` · ${fechas.length} ${fechas.length === 1 ? "viaje" : "viajes"}` : ""}`}
            </button>
          ) : (
            <button type="button" className="fl-btn fl-btn--principal" disabled={!listoCel(pasoCel)} onClick={seguir}>
              Seguir
            </button>
          )
        }
      >
        {pasoCel === "recorrido" && (
          <PasoRecorrido paradas={e.paradas} lugares={lugares} abierta={abierta} setAbierta={setAbierta} bloqueado={suspendida} onCambiar={(ps) => cambiar({ paradas: ps })} />
        )}
        {pasoCel === "servicio" && (
          <PasoServicio
            servicio={e.servicio}
            ayudantes={e.ayudantes}
            escalera={hayEscalera(e.paradas)}
            onServicio={(sv) => {
              const ay = sv === "EQUIPO" ? 2 : e.ayudantes === 2 ? null : e.ayudantes;
              cambiar({ servicio: sv, ayudantes: hayEscalera(e.paradas) && ay === 0 ? null : ay });
            }}
            onAyudantes={(n) => cambiar({ ayudantes: n })}
          />
        )}
        {pasoCel === "chofer" && <PasoChofer choferes={choferes} elegido={e.chofer} onElegir={(id) => cambiar({ chofer: id })} />}
        {pasoCel === "cuando" && pasoCuando}
        {pasoCel === "detalles" && (
          <>
            <PasoNotas motivo={e.motivo} indicaciones={e.indicaciones} largoDescripcion={armarDescripcion(e.queEs, e.indicaciones).length} onCambiar={(c) => cambiar(c)} />
            <PasoCarga
              queEs={e.queEs}
              bultos={e.bultos}
              peso={e.peso}
              pesoOtro={e.pesoOtro}
              cuidados={e.cuidados}
              onCambiar={(c) => cambiar(c)}
              onCuidados={(c) => cambiar({ cuidados: c, cargaVista: true })}
              onSaltear={() => cambiar({ cargaVista: true })}
            />
          </>
        )}
        {pasoCel === "revisar" && (
          <>
            <Grupo>
              <Fila titulo="Se repite" sub={seRepite || "—"} onClick={() => setPasoCel("cuando")} />
              <Fila titulo="Recorrido" sub={recorridoTxt || "—"} onClick={() => setPasoCel("recorrido")} />
              <Fila titulo="Vehículo" sub={servicioTxt || "—"} onClick={() => setPasoCel("servicio")} />
              <Fila titulo="Chofer" sub={chofer ? `${chofer.nombre} ${chofer.apellido}` : "—"} onClick={() => setPasoCel("chofer")} />
              <Fila titulo="Detalles" sub={[e.motivo.trim(), resumenCarga(e)].filter(Boolean).join(" · ") || "—"} onClick={() => setPasoCel("detalles")} />
            </Grupo>
            <div className="cel-tarjeta cel-as__tira">{tiraDias}</div>
            <div className="cel-tarjeta cel-as__precio">
              <span className="cel-as__precio-etq">
                Precio estimado por viaje
                <Info>Lo calcula Fleter con el recorrido, el horario del primer viaje y el servicio. Cada viaje de la serie tiene su propio precio.</Info>
              </span>
              {cotizando ? (
                <span className="fl-esq" style={{ width: 160, height: 34 }} />
              ) : precio ? (
                <>
                  <strong className="cel-as__precio-total">{plata(precio.total)}</strong>
                  <span className="cel-as__precio-rango">
                    Entre {plata(precio.bajo)} y {plata(precio.alto)}
                  </span>
                </>
              ) : (
                <span className="as-precio__vacio">{vigente?.error ?? "Completá chofer, días, recorrido y servicio."}</span>
              )}
            </div>
            <Grupo>
              <Fila
                titulo={
                  <span className="as-etq">
                    Factura A <Info>Si la necesitás, el precio incluye el IVA discriminado.</Info>
                  </span>
                }
                derecha={<Interruptor activo={e.facturaA} etiqueta="Factura A" onCambiar={(v) => cambiar({ facturaA: v })} />}
              />
            </Grupo>
            {!completo && !suspendida && <p className="as-falta">Falta: {[...faltan, ...(rep.dias.length && !fechas.length ? ["días con viajes"] : [])].join(", ")}.</p>}
            {creando && rep.tipo === "mes" && rep.dias.length > 1 && <p className="as-falta">Creamos una serie por cada día del mes: puede tardar unos segundos.</p>}
            {error && (
              <p className="fl-error" role="alert">
                {error}
              </p>
            )}
          </>
        )}
      </PasosCelular>
    );
  }

  return (
    <div className="fl fl-pantalla as as--serie">
      <div className="as__izq">
        <div className="as__cabeza">
          <h1 className="fl-titulo as__titulo">Programar una serie</h1>
        </div>
        {suspendida && <Aviso tipo="warn">Tu PyME está suspendida: no podés programar series hasta regularizar el plan.</Aviso>}
        {errorCarga && <Aviso>{errorCarga}</Aviso>}

        <section className="as-tarjeta fl-tarjeta" aria-live="polite">
          <ol className="as-linea-pasos">
            {PASOS.map((p, i) => {
              const ok = listo(p);
              const actual = vista === p;
              return (
                <li key={p} className={`${ok ? "is-listo" : ""}${actual ? " is-actual" : ""}`}>
                  <button type="button" onClick={() => setVista(p)} aria-current={actual ? "step" : undefined}>
                    <span className="as-linea-pasos__n">{ok && !actual ? <Check size={14} /> : i + 1}</span>
                    <span className="as-linea-pasos__txt">{NOMBRE[p]}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="as-tarjeta__fila">
            <h2 className="as-tarjeta__preg">{PREGUNTA[vista]}</h2>
            {vista !== "chofer" && (
              <button type="button" className="as-tarjeta__ant" onClick={() => setVista(anterior)}>
                ← Anterior
              </button>
            )}
          </div>
          <div className="as-tarjeta__cuerpo fl-desliza" key={vista}>
            {vista === "chofer" && <PasoChofer choferes={choferes} elegido={e.chofer} onElegir={(id) => cambiar({ chofer: id }, "chofer")} />}
            {vista === "cuando" && pasoCuando}
            {vista === "recorrido" && (
              <PasoRecorrido paradas={e.paradas} lugares={lugares} abierta={abierta} setAbierta={setAbierta} bloqueado={suspendida} onCambiar={(ps, c) => cambiar({ paradas: ps }, c ? "recorrido" : undefined)} />
            )}
            {vista === "servicio" && (
              <PasoServicio
                servicio={e.servicio}
                ayudantes={e.ayudantes}
                escalera={hayEscalera(e.paradas)}
                onServicio={(s) => {
                  const ay = s === "EQUIPO" ? 2 : e.ayudantes === 2 ? null : e.ayudantes;
                  cambiar({ servicio: s, ayudantes: hayEscalera(e.paradas) && ay === 0 ? null : ay }, "servicio");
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
              <PasoNotas motivo={e.motivo} indicaciones={e.indicaciones} largoDescripcion={armarDescripcion(e.queEs, e.indicaciones).length} onCambiar={(c) => cambiar(c)} />
            )}
          </div>
        </section>

        <Recibo className="as-recibo" cuerpo="as-recibo__cuerpo">
          <div className="as-recibo__grilla">
            {linea("chofer", "Chofer", chofer ? `${chofer.nombre} ${chofer.apellido}` : "")}
            {linea("cuando", "Se repite", seRepite)}
            <div className="as-linea is-fija">
              <span className="fl-etiqueta">Viajes</span>
              <span className={`as-linea__valor${fechas.length ? "" : " is-vacio"}`}>
                {fechas.length ? `${fechas.length} en 30 días, hasta el ${fmtFechaCorta(fechas[fechas.length - 1])}` : "—"}
              </span>
            </div>
            {linea("recorrido", "Recorrido", recorridoTxt)}
            {linea("servicio", "Servicio", servicioTxt)}
            {linea("carga", "Carga", resumenCarga(e), e.cargaVista ? "Sin datos" : "Opcional")}
          </div>
          {tiraDias}
          <Corte />
          <div className="as-recibo__pie">
            <div className="as-precio">
              <span className="fl-etiqueta as-etq">
                Precio estimado por viaje
                <Info>Lo calcula Fleter con el recorrido, el horario del primer viaje y el servicio. Cada viaje de la serie tiene su propio precio.</Info>
              </span>
              {cotizando ? (
                <>
                  <span className="fl-esq" style={{ width: 140, height: 30 }} />
                  <span className="fl-esq" style={{ width: 120, height: 12 }} />
                </>
              ) : precio ? (
                <>
                  <strong className="as-precio__total fl-imprime">{plata(precio.total)}</strong>
                  <span className="as-precio__rango">
                    {plata(precio.bajo)} a {plata(precio.alto)}
                  </span>
                </>
              ) : (
                <span className="as-precio__vacio">{vigente?.error ?? "Completá chofer, días, recorrido y servicio."}</span>
              )}
            </div>
            <div className="as-factura">
              <span>Factura A</span>
              <Info>Si la necesitás, el precio incluye el IVA discriminado.</Info>
              <Interruptor activo={e.facturaA} etiqueta="Factura A" onCambiar={(v) => cambiar({ facturaA: v })} />
            </div>
            <button type="button" className="fl-btn fl-btn--principal fl-btn--grande as-enviar" disabled={!completo || creando || suspendida} onClick={crear}>
              {creando ? "Creando…" : `Crear la serie${fechas.length ? ` · ${fechas.length} ${fechas.length === 1 ? "viaje" : "viajes"}` : ""}`}
            </button>
          </div>
          {!completo && !suspendida && <p className="as-falta">Falta: {[...faltan, ...(rep.dias.length && !fechas.length ? ["días con viajes"] : [])].join(", ")}.</p>}
          {creando && rep.tipo === "mes" && rep.dias.length > 1 && <p className="as-falta">Creamos una serie por cada día del mes: puede tardar unos segundos.</p>}
          {error && (
            <p className="fl-error as-error" role="alert">
              {error}
            </p>
          )}
        </Recibo>
      </div>

      <MapaAsignar paradas={e.paradas} lugares={lugares} estimado={precio?.estimado} enRecorrido={vista === "recorrido"} onLugar={lugarDelMapa} />
    </div>
  );
}

function SerieHecha({ resultado, onOtra }: { resultado: Resultado; onOtra: () => void }) {
  const { creadas, fallidas } = resultado;
  const total = creadas.reduce((n, c) => n + c.viajes.length, 0);
  const salteadas = creadas.flatMap((c) => c.salteadas);
  const ajustadas = creadas.flatMap((c) => c.ajustadas);
  const s0 = creadas[0].serie;
  return (
    <div className="fl fl-pantalla as">
      <div className="as__hecho fl-imprime">
        <Recibo cuerpo="as-hecho">
          <span className="as-hecho__ok">
            <Check size={22} />
          </span>
          <h1 className="fl-titulo">{creadas.length === 1 ? `Serie #${s0.id_serie} creada` : `${creadas.length} series creadas`}</h1>
          <p className="fl-sub">
            Le asignamos {total} {total === 1 ? "viaje" : "viajes"} a {s0.conductor?.nombre ?? "tu chofer"}, del {fmtFechaCorta(s0.fecha_desde)} al{" "}
            {fmtFechaCorta(s0.fecha_hasta)}: los confirma uno por uno.
          </p>
          {fallidas.length > 0 && (
            <Aviso>
              No se pudo crear la serie de {fallidas.map((f) => `el día ${f.dia} (${f.error})`).join(", ")}. Las demás quedaron creadas.
            </Aviso>
          )}
          {salteadas.length > 0 && (
            <Aviso tipo="warn">
              No se crearon {salteadas.length} {salteadas.length === 1 ? "fecha" : "fechas"}:{" "}
              {salteadas.map((s) => `${fmtFechaCorta(s.fecha)} (${MOTIVO_SALTEADA[s.motivo] ?? s.motivo})`).join(", ")}.
            </Aviso>
          )}
          {ajustadas.length > 0 && (
            <p className="as-nota">Pasamos al último día del mes: {ajustadas.map((a) => fmtFechaCorta(a.fecha)).join(", ")}.</p>
          )}
          <Corte />
          <div className="as-hecho__series">
            {creadas.map((c) => (
              <Fragment key={c.serie.id_serie}>
                <Link href={`/series/${c.serie.id_serie}`} className="as-hecho__serie">
                  <span>{describirRecurrencia(c.serie)}</span>
                  <strong>
                    {c.viajes.length} {c.viajes.length === 1 ? "viaje" : "viajes"} ›
                  </strong>
                </Link>
              </Fragment>
            ))}
          </div>
          <div className="as-hecho__acciones">
            <Link href={creadas.length === 1 ? `/series/${s0.id_serie}` : "/series"} className="fl-btn fl-btn--principal">
              {creadas.length === 1 ? "Ver la serie" : "Ver las series"}
            </Link>
            <button type="button" className="fl-btn fl-btn--secundario" onClick={onOtra}>
              Programar otra
            </button>
          </div>
        </Recibo>
      </div>
    </div>
  );
}

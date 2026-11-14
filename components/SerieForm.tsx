"use client";

import { useState } from "react";
import ParadasEditor, {
  hayEscalera,
  paradasAEnvio,
  paradasCompletas,
  paradasVacias,
  validarParadas,
  type ParadaForm,
} from "@/components/ParadasEditor";
import { labelStyle } from "@/components/ViajeForm";
import DatosServicio, {
  datosServicioAEnvio,
  datosServicioIniciales,
  validarDatosServicio,
  type DatosServicioForm,
} from "@/components/DatosServicio";
import CotizacionPrecio from "@/components/CotizacionPrecio";
import { errorEscalera } from "@/lib/precio-v2";
import MapaParadas from "@/components/MapaParadas";
import Select from "@/components/Select";
import Aviso from "@/components/Aviso";
import { FechaPicker } from "@/components/SelectorFecha";
import {
  DESDE_MAX_DIAS,
  DIAS,
  FRECUENCIA_LABEL,
  VENTANA_MAX_DIAS,
  describirRecurrencia,
  hoyAR,
  sumarDias,
} from "@/lib/series";
import type { Chofer, FrecuenciaSerie, Lugar, SerieNueva } from "@/lib/types-pyme";

const FRECUENCIAS: FrecuenciaSerie[] = ["DIARIA", "DIAS_SEMANA", "SEMANAL", "MENSUAL"];

/**
 * Alta de una serie (Paso 4). El backend genera de una vez todos los viajes de la ventana, cada uno
 * `ASIGNADO` al chofer. Las fechas y horas son de Argentina; acá no se calculan las ocurrencias.
 */
export default function SerieForm({
  orgId,
  facturaAPorDefecto,
  choferes,
  lugares,
  onSubmit,
}: {
  orgId: number;
  facturaAPorDefecto?: boolean | null;
  choferes: Chofer[];
  lugares: Lugar[];
  onSubmit: (b: SerieNueva) => Promise<void>;
}) {
  const hoy = hoyAR();
  const [idConductor, setIdConductor] = useState<number | "">("");
  const [frecuencia, setFrecuencia] = useState<FrecuenciaSerie>("DIARIA");
  const [diasSemana, setDiasSemana] = useState<Set<number>>(new Set([1, 3, 5]));
  const [diaSemana, setDiaSemana] = useState(1);
  const [diaMes, setDiaMes] = useState(1);
  const [hora, setHora] = useState("09:00");
  const [desde, setDesde] = useState(sumarDias(hoy, 1));
  const [hasta, setHasta] = useState("");
  const [paradas, setParadas] = useState<ParadaForm[]>(paradasVacias());
  const [motivo, setMotivo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [datos, setDatos] = useState<DatosServicioForm>(() => datosServicioIniciales(null, facturaAPorDefecto));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hastaMax = sumarDias(desde || hoy, VENTANA_MAX_DIAS);

  function toggleDia(n: number) {
    setDiasSemana((prev) => {
      const next = new Set(prev);
      if (next.has(n)) next.delete(n);
      else next.add(n);
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (idConductor === "") return setError("Elegí el chofer que va a hacer los viajes.");
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) return setError("Elegí la hora de los viajes.");
    if (!desde || desde < hoy) return setError("La serie no puede empezar antes de hoy.");
    if (desde > sumarDias(hoy, DESDE_MAX_DIAS)) return setError(`La serie tiene que empezar en los próximos ${DESDE_MAX_DIAS} días.`);
    if (hasta && (hasta < desde || hasta > hastaMax)) {
      return setError(`La serie termina entre el día de inicio y ${VENTANA_MAX_DIAS} días después.`);
    }
    if (frecuencia === "DIAS_SEMANA" && diasSemana.size === 0) return setError("Elegí al menos un día de la semana.");
    const errorParadas = validarParadas(paradas);
    if (errorParadas) return setError(errorParadas);
    const errorServicio = validarDatosServicio(datos) ?? errorEscalera(datos.tipo_servicio, datos.ayudantes, hayEscalera(paradas));
    if (errorServicio) return setError(errorServicio);
    if (!motivo.trim()) return setError("Contá el motivo de los viajes.");
    if (!descripcion.trim()) return setError("Completá las indicaciones para el chofer.");

    setLoading(true);
    try {
      await onSubmit({
        ...datosServicioAEnvio(datos, "crear"),
        id_conductor: idConductor,
        frecuencia,
        ...(frecuencia === "DIAS_SEMANA" ? { dias_semana: [...diasSemana].sort((a, b) => a - b) } : {}),
        ...(frecuencia === "SEMANAL" ? { dia_semana: diaSemana } : {}),
        ...(frecuencia === "MENSUAL" ? { dia_mes: diaMes } : {}),
        hora,
        fecha_desde: desde,
        ...(hasta ? { fecha_hasta: hasta } : {}),
        paradas: paradasAEnvio(paradas),
        motivo: motivo.trim(),
        descripcion: descripcion.trim(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear la serie.");
    } finally {
      setLoading(false);
    }
  }

  // Se cotiza la primera ocurrencia: cada viaje de la serie se estima con su propia fecha.
  const cotizable =
    paradasCompletas(paradas) && !validarParadas(paradas) && !validarDatosServicio(datos) &&
    !errorEscalera(datos.tipo_servicio, datos.ayudantes, hayEscalera(paradas));
  const bodyCotizacion = cotizable
    ? {
        ...datosServicioAEnvio(datos, "crear"),
        paradas: paradasAEnvio(paradas),
        ...(desde && /^([01]\d|2[0-3]):[0-5]\d$/.test(hora)
          ? { fecha_programada: new Date(`${desde}T${hora}:00-03:00`).toISOString() }
          : {}),
      }
    : null;

  const resumen = describirRecurrencia({
    frecuencia,
    hora,
    dias_semana: [...diasSemana],
    dia_semana: diaSemana,
    dia_mes: diaMes,
  });

  return (
    <div className="form-con-mapa">
    <form onSubmit={handleSubmit} className="form-con-mapa__form">
      <div className="card" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div>
          <label htmlFor="serie-chofer" style={labelStyle}>Chofer</label>
          <Select
            id="serie-chofer"
            value={idConductor}
            onChange={setIdConductor}
            placeholder="Elegí un chofer…"
            required
            opciones={choferes.map((c) => ({ value: c.id_conductor, label: `${c.nombre} ${c.apellido}` }))}
          />
          <p className="hint">
            Le asignamos todos los viajes de la serie. Los confirma o rechaza uno por uno.
          </p>
        </div>

        <div>
          <label htmlFor="serie-frecuencia" style={labelStyle}>Se repite</label>
          <Select
            id="serie-frecuencia"
            value={frecuencia}
            onChange={setFrecuencia}
            opciones={FRECUENCIAS.map((f) => ({ value: f, label: FRECUENCIA_LABEL[f] }))}
          />

          {frecuencia === "DIAS_SEMANA" && (
            <div className="dias-semana" style={{ marginTop: 10 }}>
              {DIAS.map((d) => (
                <button
                  key={d.n}
                  type="button"
                  className={`dia-chip${diasSemana.has(d.n) ? " is-active" : ""}`}
                  aria-pressed={diasSemana.has(d.n)}
                  onClick={() => toggleDia(d.n)}
                >
                  {d.corto}
                </button>
              ))}
            </div>
          )}
          {frecuencia === "SEMANAL" && (
            <Select
              className="mt-10"
              ariaLabel="Día de la semana"
              value={diaSemana}
              onChange={setDiaSemana}
              opciones={DIAS.map((d) => ({ value: d.n, label: d.nombre }))}
            />
          )}
          {frecuencia === "MENSUAL" && (
            <>
              <Select
                className="mt-10"
                ariaLabel="Día del mes"
                value={diaMes}
                onChange={setDiaMes}
                opciones={Array.from({ length: 31 }, (_, i) => ({ value: i + 1, label: `Día ${i + 1}` }))}
              />
              {diaMes > 28 && (
                <p className="hint">
                  En los meses que no tienen día {diaMes}, el viaje va el último día del mes.
                </p>
              )}
            </>
          )}
        </div>

        <div className="form-row">
          <div>
            <label htmlFor="serie-desde" style={labelStyle}>Desde y hora</label>
            <FechaPicker
              id="serie-desde"
              value={desde}
              hora={hora}
              conHora
              required
              min={hoy}
              max={sumarDias(hoy, DESDE_MAX_DIAS)}
              onChange={(f, h) => {
                setDesde(f);
                if (h) setHora(h);
              }}
            />
          </div>
          <div>
            <label htmlFor="serie-hasta" style={labelStyle}>
              Hasta <span style={{ fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>(opcional)</span>
            </label>
            <FechaPicker
              id="serie-hasta"
              value={hasta}
              min={desde}
              max={hastaMax}
              placeholder="Sin fecha de fin"
              onChange={(f) => setHasta(f)}
            />
          </div>
        </div>
        <p className="note" style={{ marginTop: -10 }}>
          {resumen}, hora de Argentina. Se crean de una vez todos los viajes {hasta ? "hasta esa fecha" : `de los ${VENTANA_MAX_DIAS} días siguientes`} (como máximo {VENTANA_MAX_DIAS} días). La serie no se renueva sola.
        </p>

        <div>
          <label style={labelStyle}>Recorrido</label>
          <ParadasEditor paradas={paradas} onChange={setParadas} lugares={lugares} />
        </div>

        <div>
          <label htmlFor="serie-motivo" style={labelStyle}>Motivo de los viajes</label>
          <input
            id="serie-motivo"
            className="input"
            maxLength={120}
            placeholder="Ej.: reparto semanal a sucursales"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            required
          />
          <p className="hint">Se copia a cada viaje de la serie.</p>
        </div>

        <div>
          <label htmlFor="serie-descripcion" style={labelStyle}>Indicaciones para el chofer</label>
          <textarea
            id="serie-descripcion"
            className="input"
            rows={3}
            maxLength={500}
            placeholder="Qué lleva, a quién preguntar, horario de recepción…"
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            required
          />
        </div>

        <div>
          <p className="form-seccion">Servicio y carga</p>
          <DatosServicio valor={datos} onChange={setDatos} idPrefix="serie" labelStyle={labelStyle} />
        </div>

        <CotizacionPrecio orgId={orgId} body={bodyCotizacion} nota="por viaje, con la fecha del primero" />

        {error && <Aviso onCerrar={() => setError(null)}>{error}</Aviso>}
        <div style={{ borderTop: "1px solid var(--line)", paddingTop: 16 }}>
          <button
            type="submit"
            className="btn btn--primary"
            disabled={loading || !paradasCompletas(paradas)}
            style={{ width: "100%", justifyContent: "center", opacity: loading || !paradasCompletas(paradas) ? 0.5 : 1 }}
          >
            {loading ? "Creando los viajes… (puede tardar unos segundos)" : "Crear la serie"}
          </button>
        </div>
      </div>
    </form>
    <MapaParadas paradas={paradas} />
    </div>
  );
}

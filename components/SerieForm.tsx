"use client";

import { useState } from "react";
import ParadasEditor, {
  paradasAEnvio,
  paradasCompletas,
  paradasVacias,
  validarParadas,
  type ParadaForm,
} from "@/components/ParadasEditor";
import { CondicionesSelector, labelStyle, toggleEnSet } from "@/components/ViajeForm";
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
  choferes,
  lugares,
  onSubmit,
}: {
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
  const [condiciones, setCondiciones] = useState<Set<string>>(new Set());
  const [descripcion, setDescripcion] = useState("");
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

    setLoading(true);
    try {
      await onSubmit({
        id_conductor: idConductor,
        frecuencia,
        ...(frecuencia === "DIAS_SEMANA" ? { dias_semana: [...diasSemana].sort((a, b) => a - b) } : {}),
        ...(frecuencia === "SEMANAL" ? { dia_semana: diaSemana } : {}),
        ...(frecuencia === "MENSUAL" ? { dia_mes: diaMes } : {}),
        hora,
        fecha_desde: desde,
        ...(hasta ? { fecha_hasta: hasta } : {}),
        paradas: paradasAEnvio(paradas),
        condiciones_requeridas: Array.from(condiciones),
        ...(descripcion.trim() ? { descripcion: descripcion.trim() } : {}),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear la serie.");
    } finally {
      setLoading(false);
    }
  }

  const resumen = describirRecurrencia({
    frecuencia,
    hora,
    dias_semana: [...diasSemana],
    dia_semana: diaSemana,
    dia_mes: diaMes,
  });

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: 560 }}>
      <div className="card" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div>
          <label htmlFor="serie-chofer" style={labelStyle}>Chofer</label>
          <select
            id="serie-chofer"
            className="input"
            value={idConductor}
            onChange={(e) => setIdConductor(e.target.value === "" ? "" : Number(e.target.value))}
            required
          >
            <option value="">Elegí un chofer…</option>
            {choferes.map((c) => (
              <option key={c.id_conductor} value={c.id_conductor}>{c.nombre} {c.apellido}</option>
            ))}
          </select>
          <p className="note" style={{ marginTop: 8 }}>
            Le asignamos todos los viajes de la serie. Los confirma o rechaza uno por uno.
          </p>
        </div>

        <div>
          <label htmlFor="serie-frecuencia" style={labelStyle}>Se repite</label>
          <select
            id="serie-frecuencia"
            className="input"
            value={frecuencia}
            onChange={(e) => setFrecuencia(e.target.value as FrecuenciaSerie)}
          >
            {FRECUENCIAS.map((f) => <option key={f} value={f}>{FRECUENCIA_LABEL[f]}</option>)}
          </select>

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
            <select className="input" style={{ marginTop: 10 }} aria-label="Día de la semana" value={diaSemana} onChange={(e) => setDiaSemana(Number(e.target.value))}>
              {DIAS.map((d) => <option key={d.n} value={d.n}>{d.nombre}</option>)}
            </select>
          )}
          {frecuencia === "MENSUAL" && (
            <>
              <select className="input" style={{ marginTop: 10 }} aria-label="Día del mes" value={diaMes} onChange={(e) => setDiaMes(Number(e.target.value))}>
                {Array.from({ length: 31 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>Día {n}</option>)}
              </select>
              {diaMes > 28 && (
                <p className="note" style={{ marginTop: 8 }}>
                  En los meses que no tienen día {diaMes}, el viaje va el último día del mes.
                </p>
              )}
            </>
          )}
        </div>

        <div className="form-row">
          <div>
            <label htmlFor="serie-hora" style={labelStyle}>Hora</label>
            <input id="serie-hora" type="time" className="input" value={hora} onChange={(e) => setHora(e.target.value)} required />
          </div>
          <div />
        </div>

        <div className="form-row">
          <div>
            <label htmlFor="serie-desde" style={labelStyle}>Desde</label>
            <input
              id="serie-desde"
              type="date"
              className="input"
              min={hoy}
              max={sumarDias(hoy, DESDE_MAX_DIAS)}
              value={desde}
              onChange={(e) => setDesde(e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="serie-hasta" style={labelStyle}>
              Hasta <span style={{ fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>(opcional)</span>
            </label>
            <input
              id="serie-hasta"
              type="date"
              className="input"
              min={desde}
              max={hastaMax}
              value={hasta}
              onChange={(e) => setHasta(e.target.value)}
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
          <label style={labelStyle}>
            Condiciones especiales <span style={{ fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>(opcional)</span>
          </label>
          <CondicionesSelector value={condiciones} onToggle={(c) => setCondiciones((prev) => toggleEnSet(prev, c))} />
        </div>

        <div>
          <label htmlFor="serie-descripcion" style={labelStyle}>
            Indicaciones <span style={{ fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>(opcional)</span>
          </label>
          <textarea
            id="serie-descripcion"
            className="input"
            rows={3}
            maxLength={500}
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
          />
        </div>

        {error && (
          <p style={{ fontSize: 12.5, color: "var(--err)", background: "var(--err-soft)", padding: "8px 12px", borderRadius: "var(--radius-sm)" }}>
            {error}
          </p>
        )}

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
  );
}

"use client";

import { useState } from "react";
import ParadasEditor, {
  paradasAEnvio,
  paradasCompletas,
  paradasVacias,
  validarParadas,
  type ParadaForm,
} from "@/components/ParadasEditor";
import type { Chofer, Lugar, ParadaNueva } from "@/lib/types-pyme";

type Condicion = "FRAGIL" | "REFRIGERADO" | "CARGA_PESADA" | "PELIGROSO" | "VOLUMINOSO";

export interface ViajeFormValores {
  id_conductor?: number;
  /** Hora local, formato del `<input type="datetime-local">`. */
  fecha: string;
  paradas: ParadaForm[];
  condiciones: string[];
  descripcion: string;
}

export interface ViajeFormEnvio {
  id_conductor?: number;
  fecha_programada: string;
  paradas: ParadaNueva[];
  condiciones_requeridas: string[];
  descripcion: string;
}

const CONDICIONES: { value: Condicion; label: string }[] = [
  { value: "FRAGIL", label: "Frágil" },
  { value: "REFRIGERADO", label: "Refrigerado" },
  { value: "CARGA_PESADA", label: "Carga pesada" },
  { value: "PELIGROSO", label: "Peligroso" },
  { value: "VOLUMINOSO", label: "Voluminoso" },
];

/**
 * Anticipación mínima para programar un viaje, en minutos.
 *
 * La autoridad es el backend (`ANTICIPACION_MINIMA_MINUTOS`, default 60): valida
 * el mínimo y responde `400` si no se cumple. Acá se replica sólo para evitar el
 * ida y vuelta. En staging el backend la baja (incluso a 0) para poder crear un
 * viaje y debuggearlo al toque, así que esto tiene que poder acompañarlo.
 */
const ANTICIPACION_MINIMA_MINUTOS = Number(process.env.NEXT_PUBLIC_ANTICIPACION_MINIMA_MINUTOS ?? 0);

const pad = (n: number) => String(n).padStart(2, "0");

/** `<input type="datetime-local">` espera hora **local**: no usar `toISOString()` (UTC). */
export function aFechaLocal(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function getMinFecha() {
  const d = new Date();
  d.setMinutes(d.getMinutes() + ANTICIPACION_MINIMA_MINUTOS);
  return aFechaLocal(d);
}

export const labelStyle = {
  display: "block",
  fontSize: 11.5,
  fontWeight: 700,
  letterSpacing: "0.06em",
  textTransform: "uppercase" as const,
  color: "var(--ink-3)",
  marginBottom: 8,
};

/** Chips de condiciones especiales del viaje (también los usa la serie). */
export function CondicionesSelector({ value, onToggle }: { value: Set<string>; onToggle: (c: string) => void }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      {CONDICIONES.map(({ value: c, label }) => {
        const active = value.has(c);
        return (
          <button
            key={c}
            type="button"
            onClick={() => onToggle(c)}
            style={{
              padding: "5px 12px",
              borderRadius: "var(--radius-sm)",
              border: "1px solid",
              borderColor: active ? "var(--info)" : "var(--line-strong)",
              background: active ? "var(--info-soft)" : "var(--surface)",
              color: active ? "var(--info)" : "var(--ink-2)",
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

export function toggleEnSet(prev: Set<string>, c: string): Set<string> {
  const next = new Set(prev);
  if (next.has(c)) next.delete(c);
  else next.add(c);
  return next;
}

/**
 * Formulario de un viaje de PyME, compartido por "Pedir viaje" y "Editar viaje".
 * El precio y la zona los calcula el backend: acá no se estiman.
 */
export default function ViajeForm({
  choferes,
  lugares,
  inicial,
  submitLabel,
  enviandoLabel,
  onSubmit,
}: {
  /** Si viene, muestra el selector de chofer (crear). En edición no se pasa: el chofer se cambia con "Reasignar". */
  choferes?: Chofer[];
  /** Lugares guardados de la PyME, para elegirlos como parada. */
  lugares?: Lugar[];
  inicial?: ViajeFormValores;
  submitLabel: string;
  enviandoLabel: string;
  onSubmit: (v: ViajeFormEnvio) => Promise<void>;
}) {
  const [idConductor, setIdConductor] = useState<number | "">(inicial?.id_conductor ?? "");
  const [fecha, setFecha] = useState(inicial?.fecha ?? "");
  const [descripcion, setDescripcion] = useState(inicial?.descripcion ?? "");
  const [paradas, setParadas] = useState<ParadaForm[]>(inicial?.paradas.length ? inicial.paradas : paradasVacias());
  const [condiciones, setCondiciones] = useState<Set<string>>(new Set(inicial?.condiciones ?? []));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleCondicion = (c: string) => setCondiciones((prev) => toggleEnSet(prev, c));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (choferes && idConductor === "") return setError("Elegí el chofer que va a hacer el viaje.");
    if (!fecha) return setError("Seleccioná la fecha y hora del viaje.");
    const errorParadas = validarParadas(paradas);
    if (errorParadas) return setError(errorParadas);

    setLoading(true);
    try {
      await onSubmit({
        id_conductor: idConductor === "" ? undefined : idConductor,
        fecha_programada: new Date(fecha).toISOString(),
        paradas: paradasAEnvio(paradas),
        condiciones_requeridas: Array.from(condiciones),
        descripcion: descripcion.trim(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar el viaje.");
    } finally {
      setLoading(false);
    }
  }

  const coordsCompletas = paradasCompletas(paradas);

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: 560 }}>
      <div className="card" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {choferes && (
          <div>
            <label htmlFor="chofer" style={labelStyle}>Chofer</label>
            <select
              id="chofer"
              className="input"
              value={idConductor}
              onChange={(e) => setIdConductor(e.target.value === "" ? "" : Number(e.target.value))}
              required
            >
              <option value="">Elegí un chofer…</option>
              {choferes.map((c) => (
                <option key={c.id_conductor} value={c.id_conductor}>
                  {c.nombre} {c.apellido}
                </option>
              ))}
            </select>
            <p className="note" style={{ marginTop: 8 }}>
              El chofer confirma el viaje y elige con qué vehículo lo hace.
            </p>
          </div>
        )}

        <div>
          <label htmlFor="fecha" style={labelStyle}>Fecha y hora</label>
          <input
            id="fecha"
            type="datetime-local"
            className="input"
            min={getMinFecha()}
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            required
          />
        </div>

        <div>
          <label style={labelStyle}>Recorrido</label>
          <ParadasEditor paradas={paradas} onChange={setParadas} lugares={lugares} />
        </div>

        <div>
          <label style={labelStyle}>
            Condiciones especiales <span style={{ fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>(opcional)</span>
          </label>
          <CondicionesSelector value={condiciones} onToggle={toggleCondicion} />
        </div>

        <div>
          <label htmlFor="descripcion" style={labelStyle}>
            Indicaciones <span style={{ fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>(opcional)</span>
          </label>
          <textarea
            id="descripcion"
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
            disabled={loading || !coordsCompletas}
            style={{ width: "100%", justifyContent: "center", opacity: loading || !coordsCompletas ? 0.5 : 1 }}
          >
            {loading ? enviandoLabel : submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}

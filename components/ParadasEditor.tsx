"use client";

import { useRef } from "react";
import { MapPin, X } from "lucide-react";
import AddressInput from "@/components/AddressInput";
import Select from "@/components/Select";
import { ACCESO_LABEL, OPERACION_LABEL } from "@/lib/precio-v2";
import {
  MAX_PARADAS,
  type AccesoParada,
  type DatosParadaDeclarados,
  type Lugar,
  type OperacionParada,
  type ParadaNueva,
} from "@/lib/types-pyme";

/** Una parada del formulario: dirección libre (con coordenadas de Places) o un lugar guardado. */
export interface ParadaForm {
  id: number;
  direccion: string;
  lat: number | null;
  lng: number | null;
  /** Si viene, la parada se manda como `{ id_lugar }` y el backend copia dirección y coordenadas. */
  id_lugar?: number;
  nombreLugar?: string;
  /** Precio v2. Vacío = no declarado (con un lugar guardado, el backend copia el del lugar). */
  acceso?: AccesoParada | "";
  /** Texto para poder dejarlo vacío. Obligatorio con ESCALERA o ASCENSOR. */
  pisos?: string;
  operacion?: OperacionParada | "";
}

const ACCESOS: AccesoParada[] = ["PLANTA_BAJA", "ESCALERA", "ASCENSOR"];
const OPERACIONES: OperacionParada[] = ["CARGA", "DESCARGA", "CARGA_Y_DESCARGA"];
const conPisos = (a: ParadaForm["acceso"]) => a === "ESCALERA" || a === "ASCENSOR";

/** Hay alguna parada con escalera (exige ayudante o servicio EQUIPO). */
export const hayEscalera = (paradas: ParadaForm[]) => paradas.some((p) => p.acceso === "ESCALERA");

export const paradasVacias = (): ParadaForm[] => [
  { id: 1, direccion: "", lat: null, lng: null },
  { id: 2, direccion: "", lat: null, lng: null },
];

/** Error de validación de las paradas, o `null` si están listas para mandar. */
export function validarParadas(paradas: ParadaForm[]): string | null {
  if (paradas.length > MAX_PARADAS) return `Un viaje puede tener como máximo ${MAX_PARADAS} paradas.`;
  if (paradas.some((p) => p.id_lugar == null && !p.direccion.trim())) return "Completá todas las direcciones.";
  if (paradas.some((p) => p.id_lugar == null && (p.lat === null || p.lng === null))) {
    return "Seleccioná cada dirección desde el menú de sugerencias para confirmar la ubicación.";
  }
  for (const [i, p] of paradas.entries()) {
    if (!conPisos(p.acceso)) continue;
    const n = Number((p.pisos ?? "").trim());
    if (!(p.pisos ?? "").trim() || !Number.isInteger(n) || n < 0 || n > 60) {
      return `Parada ${i + 1}: con ${ACCESO_LABEL[p.acceso as AccesoParada].toLowerCase()} indicá los pisos (0 a 60).`;
    }
  }
  return null;
}

export const paradasCompletas = (paradas: ParadaForm[]) =>
  paradas.every((p) => p.id_lugar != null || (p.lat !== null && p.lng !== null));

/** Body de las paradas: `{ id_lugar }` o coordenadas, nunca las dos cosas, más lo declarado. */
export function paradasAEnvio(paradas: ParadaForm[]): ParadaNueva[] {
  return paradas.map((p) => {
    const declarado: DatosParadaDeclarados = {};
    if (p.acceso) {
      declarado.acceso = p.acceso;
      if (conPisos(p.acceso)) declarado.pisos = Number(p.pisos);
    }
    if (p.operacion) declarado.operacion = p.operacion;
    return p.id_lugar != null
      ? { id_lugar: p.id_lugar, ...declarado }
      : { lat: p.lat!, lng: p.lng!, direccion: p.direccion.trim(), ...declarado };
  });
}

/**
 * Recorrido de un viaje o de una serie: origen, intermedias y destino. Cada parada se escribe
 * (Google Places) o se elige de los lugares guardados de la PyME.
 */
export default function ParadasEditor({
  paradas,
  onChange,
  lugares = [],
  conDetalle = true,
}: {
  paradas: ParadaForm[];
  onChange: (fn: (prev: ParadaForm[]) => ParadaForm[]) => void;
  lugares?: Lugar[];
  /** Acceso, pisos y operación por parada (Precio v2). */
  conDetalle?: boolean;
}) {
  const nextIdRef = useRef(100);
  const alTope = paradas.length >= MAX_PARADAS;

  function agregarParada() {
    if (alTope) return;
    onChange((prev) => {
      const destino = prev[prev.length - 1];
      return [...prev.slice(0, -1), { id: nextIdRef.current++, direccion: "", lat: null, lng: null }, destino];
    });
  }

  const actualizar = (id: number, cambio: Partial<ParadaForm>) =>
    onChange((prev) => prev.map((p) => (p.id === id ? { ...p, ...cambio } : p)));
  const sinLugar = { id_lugar: undefined, nombreLugar: undefined };

  function elegirLugar(id: number, idLugar: number) {
    const l = lugares.find((x) => x.id_lugar === idLugar);
    if (!l) return;
    actualizar(id, { direccion: l.direccion, lat: l.lat, lng: l.lng, id_lugar: l.id_lugar, nombreLugar: l.nombre });
  }

  return (
    <div>
      <div style={{ position: "relative" }}>
        <div style={{ position: "absolute", left: 10, top: 18, bottom: 18, width: 1.5, background: "var(--line-strong)" }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {paradas.map((parada, idx) => {
            const isOrigen = idx === 0;
            const isDestino = idx === paradas.length - 1;
            const dotColor = isOrigen ? "var(--accent)" : isDestino ? "var(--ink)" : "var(--ink-3)";
            return (
              <div key={parada.id}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, position: "relative" }}>
                <div
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: isDestino ? "3px" : "50%",
                    background: dotColor,
                    border: "2.5px solid var(--surface)",
                    boxShadow: `0 0 0 1.5px ${dotColor}`,
                    flexShrink: 0,
                  }}
                />
                {parada.id_lugar != null ? (
                  <div className="parada-lugar">
                    <MapPin size={14} className="parada-lugar__icon" />
                    <div className="parada-lugar__texto">
                      <strong>{parada.nombreLugar}</strong>
                      <span>{parada.direccion}</span>
                    </div>
                    <button
                      type="button"
                      className="parada-lugar__quitar"
                      title="Escribir otra dirección"
                      onClick={() => actualizar(parada.id, { ...sinLugar, direccion: "", lat: null, lng: null })}
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <AddressInput
                    placeholder={isOrigen ? "Origen (acá inicia el chofer)" : isDestino ? "Destino" : `Parada ${idx}`}
                    value={parada.direccion}
                    onChange={(text) => actualizar(parada.id, { direccion: text, lat: null, lng: null })}
                    onSelect={({ address, lat, lng }) => actualizar(parada.id, { direccion: address, lat, lng })}
                    onClear={() => actualizar(parada.id, { lat: null, lng: null })}
                  />
                )}
                {lugares.length > 0 && parada.id_lugar == null && (
                  <Select
                    className="parada-lugar__select"
                    ariaLabel="Elegir un lugar guardado"
                    value=""
                    placeholder="Guardados"
                    onChange={(idLugar) => elegirLugar(parada.id, idLugar)}
                    opciones={lugares.map((l) => ({ value: l.id_lugar, label: l.nombre }))}
                  />
                )}
                {!isOrigen && !isDestino && (
                  <button
                    type="button"
                    onClick={() => onChange((prev) => prev.filter((p) => p.id !== parada.id))}
                    style={{ width: 24, height: 24, border: "none", background: "none", color: "var(--ink-3)", cursor: "pointer", fontSize: 16, padding: 0, flexShrink: 0 }}
                    title="Eliminar parada"
                  >
                    ×
                  </button>
                )}
              </div>
              {conDetalle && (
                <div className="parada-detalle">
                  <Select
                    className="parada-detalle__select"
                    ariaLabel={`Acceso a la parada ${idx + 1}`}
                    value={parada.acceso ?? ""}
                    placeholder={parada.id_lugar != null ? "Acceso: el del lugar" : "Acceso: sin indicar"}
                    onChange={(a) => actualizar(parada.id, { acceso: a, pisos: conPisos(a) ? parada.pisos ?? "" : "" })}
                    opciones={ACCESOS.map((a) => ({ value: a, label: ACCESO_LABEL[a] }))}
                  />
                  {conPisos(parada.acceso) && (
                    <input
                      className="input input--sm parada-detalle__pisos"
                      inputMode="numeric"
                      aria-label={`Pisos de la parada ${idx + 1}`}
                      placeholder="Pisos"
                      value={parada.pisos ?? ""}
                      onChange={(e) => actualizar(parada.id, { pisos: e.target.value })}
                    />
                  )}
                  <Select
                    className="parada-detalle__select"
                    ariaLabel={`Operación en la parada ${idx + 1}`}
                    value={parada.operacion ?? ""}
                    placeholder="Operación: sin indicar"
                    onChange={(o) => actualizar(parada.id, { operacion: o })}
                    opciones={OPERACIONES.map((o) => ({ value: o, label: OPERACION_LABEL[o] }))}
                  />
                </div>
              )}
              </div>
            );
          })}
        </div>
      </div>
      {alTope ? (
        <p className="note" style={{ marginTop: 10 }}>Llegaste al máximo de {MAX_PARADAS} paradas por viaje.</p>
      ) : (
        <button type="button" onClick={agregarParada} className="btn btn--ghost" style={{ marginTop: 10, fontSize: 12.5, color: "var(--ink-3)", paddingLeft: 4 }}>
          + Agregar parada intermedia
        </button>
      )}
    </div>
  );
}

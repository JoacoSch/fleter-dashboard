/**
 * Helpers de presentación de viajes compartidos entre cliente y conductor.
 * Solo ordenan y formatean lo que manda el backend: no calculan precio.
 */

export interface ParadaBase {
  orden: number;
  direccion: string;
}

export function ordenarParadas<P extends ParadaBase>(paradas: P[]): P[] {
  return [...paradas].sort((a, b) => a.orden - b.orden);
}

/**
 * Parte una dirección de Google Places ("Av. Corrientes 1234, C1043 CABA,
 * Argentina") en calle y localidad, para mostrarla en dos líneas en vez de un
 * renglón de 80 caracteres. Descarta el país.
 */
export function separarDireccion(direccion: string): { calle: string; localidad: string } {
  const partes = direccion
    .split(",")
    .map((p) => p.trim())
    .filter((p) => p && p.toLowerCase() !== "argentina");
  if (partes.length <= 1) return { calle: partes[0] ?? direccion, localidad: "" };
  return { calle: partes[0], localidad: partes.slice(1).join(", ") };
}

/** "12,4 km" / "850 m" / "—". */
export function formatKm(km: number | null | undefined): string {
  if (km == null || Number.isNaN(km)) return "—";
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toLocaleString("es-AR", { maximumFractionDigits: 1 })} km`;
}

/** "jueves 18 de septiembre" */
export function fmtDiaLargo(iso: string): string {
  return new Date(iso).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" });
}

/** "14:30" en 24 h, que es como se lee una hora de carga. */
export function fmtHora24(iso: string): string {
  return new Date(iso).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false });
}

export const PUNTUALIDAD_LABEL: Record<string, string> = {
  A_TIEMPO: "A tiempo",
  TARDE: "Tarde",
  MUY_TARDE: "Muy tarde",
};

/** Horas float del backend (`*_horas`) a "1h 15min". Sólo cambia la unidad. */
export function formatHoras(horas: number | null | undefined): string {
  if (horas == null || Number.isNaN(horas)) return "—";
  const min = Math.round(horas * 60);
  if (min === 0) return "0min";
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m}min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}min`;
}

/** `diferencia_min` del backend: positivo = llegó tarde. */
export function formatDiferencia(min: number | null | undefined): string {
  if (min == null) return "—";
  if (min === 0) return "A horario";
  return min > 0 ? `+${min} min` : `−${Math.abs(min)} min`;
}

/** A partir de cuántos minutos de desvío el color llega a su máximo. */
export const DIFERENCIA_TOPE_MIN = 30;

/**
 * Cómo pintar una `diferencia_min`: rojo si llegó tarde, amarillo si llegó
 * temprano, y más intenso cuanto mayor el desvío (`intensidad` de 0 a 1, tope
 * en `DIFERENCIA_TOPE_MIN`). A horario o sin dato, sin color.
 */
export function tonoDiferencia(min: number | null | undefined): { tono: "tarde" | "temprano" | null; intensidad: number } {
  if (min == null || min === 0) return { tono: null, intensidad: 0 };
  return {
    tono: min > 0 ? "tarde" : "temprano",
    intensidad: Math.min(1, Math.abs(min) / DIFERENCIA_TOPE_MIN),
  };
}

/** Minutos enteros del backend (`*_min`) a texto; `null` = sin dato. */
export function formatMin(min: number | null | undefined): string {
  return min == null ? "—" : `${min} min`;
}

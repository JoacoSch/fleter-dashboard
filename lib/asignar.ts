/**
 * Helpers puros de "Asignar un viaje" y "Programar una serie". Nada de precios: el precio lo calcula
 * el backend (`estimar-precio`).
 */
import type { TipoCarga } from "./types-pyme";

/** Argentina no tiene horario de verano: siempre UTC−3. */
const OFFSET_AR = "-03:00";

/** Opciones de "Qué es". No hay campo en el back: van como primera línea de la descripción. */
export const QUE_ES = ["Cajas", "Pallets", "Bolsas", "Muebles", "Electro", "Otro"] as const;
export type QueEs = (typeof QUE_ES)[number];

/** Rangos de peso del diseño. Se manda `peso_kg` con el tope del rango; "Más de 1.000" pide el número. */
export const PESOS = [
  { id: "100", label: "Hasta 100 kg", kg: 100 },
  { id: "500", label: "100 a 500 kg", kg: 500 },
  { id: "1000", label: "500 a 1.000 kg", kg: 1000 },
  { id: "mas", label: "Más de 1.000", kg: null },
] as const;
export type PesoId = (typeof PESOS)[number]["id"];
export const PESO_MAX_KG = 45_000;

export const CUIDADOS: { id: TipoCarga; label: string }[] = [
  { id: "GENERAL", label: "Nada especial" },
  { id: "FRAGIL", label: "Es frágil" },
  { id: "REFRIGERADA", label: "Va refrigerado" },
  { id: "PELIGROSA", label: "Es peligrosa" },
];

export const MOTIVO_MAX = 120;
export const DESCRIPCION_MAX = 500;

const PREFIJO = "Carga: ";

/** "Carga: Cajas, Pallets." + salto + las indicaciones. Sin "Qué es", sólo las indicaciones. */
export function armarDescripcion(queEs: readonly string[], indicaciones: string): string {
  const ind = indicaciones.trim();
  if (!queEs.length) return ind;
  const linea = `${PREFIJO}${queEs.join(", ")}.`;
  return ind ? `${linea}\n${ind}` : linea;
}

/** Inversa de `armarDescripcion`: lee "Qué es" de la primera línea, si la tiene. */
export function leerDescripcion(descripcion: string | null | undefined): { queEs: QueEs[]; indicaciones: string } {
  const d = descripcion ?? "";
  const [primera, ...resto] = d.split("\n");
  const m = primera.match(/^Carga: (.+)\.$/);
  if (!m) return { queEs: [], indicaciones: d };
  const items = m[1].split(",").map((s) => s.trim());
  const queEs = items.filter((s): s is QueEs => (QUE_ES as readonly string[]).includes(s));
  // Si la línea tiene algo que no es una opción, no era nuestra: se deja tal cual.
  if (queEs.length !== items.length) return { queEs: [], indicaciones: d };
  return { queEs, indicaciones: resto.join("\n") };
}

/** Opción de peso que corresponde a un `peso_kg` guardado. */
export function pesoDesdeKg(kg: number | null | undefined): { peso: PesoId | ""; otro: string } {
  if (kg == null) return { peso: "", otro: "" };
  if (kg <= 100) return { peso: "100", otro: "" };
  if (kg <= 500) return { peso: "500", otro: "" };
  if (kg <= 1000) return { peso: "1000", otro: "" };
  return { peso: "mas", otro: String(kg) };
}

/** `peso_kg` a mandar, `null` si no se eligió o si "Más de 1.000" no tiene un número válido. */
export function kgDesdePeso(peso: PesoId | "", otro: string): number | null {
  if (!peso) return null;
  const p = PESOS.find((x) => x.id === peso);
  if (p?.kg) return p.kg;
  const n = Number(otro.trim().replace(",", "."));
  return Number.isFinite(n) && n > 1000 && n <= PESO_MAX_KG ? n : null;
}

/** Fecha y hora de Argentina ("2026-12-16", 15, 30) → ISO en UTC. */
export function fechaHoraAR(fecha: string, hora: number, minuto: number): string {
  return new Date(`${fecha}T${String(hora).padStart(2, "0")}:${String(minuto).padStart(2, "0")}:00${OFFSET_AR}`).toISOString();
}

/** ISO → { fecha, hora, minuto } en Argentina. */
export function partesAR(iso: string): { fecha: string; hora: number; minuto: number } {
  const d = new Date(new Date(iso).getTime() - 3 * 3600_000);
  return { fecha: d.toISOString().slice(0, 10), hora: d.getUTCHours(), minuto: d.getUTCMinutes() };
}

/** El horario se puede elegir: no pasó y cumple la anticipación mínima. */
export function horarioValido(fecha: string, hora: number, minuto: number, ahora: Date, anticipacionMin: number): boolean {
  return new Date(fechaHoraAR(fecha, hora, minuto)).getTime() >= ahora.getTime() + anticipacionMin * 60_000;
}

/** Celdas del calendario (lunes primero): `null` = hueco antes del día 1. */
export function diasDelMes(anio: number, mes: number): (string | null)[] {
  const primero = new Date(Date.UTC(anio, mes - 1, 1, 12));
  const lead = (primero.getUTCDay() + 6) % 7;
  const ultimo = new Date(Date.UTC(anio, mes, 0, 12)).getUTCDate();
  const out: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let d = 1; d <= ultimo; d++) out.push(`${anio}-${String(mes).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
  return out;
}

const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

/** "mié 16/12 · 15:30 h". */
export function textoSale(fecha: string, hora: number, minuto: number): string {
  const [y, m, d] = fecha.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d, 12)).getUTCDay();
  return `${DIAS[dow]} ${d}/${m} · ${String(hora).padStart(2, "0")}:${String(minuto).padStart(2, "0")} h`;
}

/** "15:30" de un ISO, en Argentina. */
export function horaAR(iso: string): string {
  const { hora, minuto } = partesAR(iso);
  return `${String(hora).padStart(2, "0")}:${String(minuto).padStart(2, "0")}`;
}

/** "1 h", "1 h 30 min", "45 min". */
export function textoHoras(h: number): string {
  const total = Math.round(h * 60);
  const hh = Math.floor(total / 60);
  const mm = total % 60;
  if (!hh) return `${mm} min`;
  return mm ? `${hh} h ${mm} min` : `${hh} h`;
}

/**
 * Lo que cambió entre dos bodies, para que el PUT de editar mande sólo eso. Compara por valor
 * (las paradas, como JSON).
 */
export function diferencias<T extends object>(antes: T, ahora: T): Partial<T> {
  const out: Partial<T> = {};
  for (const k of Object.keys(ahora) as (keyof T)[]) {
    if (JSON.stringify(antes[k] ?? null) !== JSON.stringify(ahora[k] ?? null)) out[k] = ahora[k];
  }
  return out;
}

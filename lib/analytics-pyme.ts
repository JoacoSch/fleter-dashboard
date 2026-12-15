/**
 * Cálculo *de pantalla* del Analytics de la PyME (autorizado el 15-09; ver CLAUDE.md → D6).
 * Los números vienen agregados de `GET /api/organizaciones/:id/analytics`; acá sólo se arman los
 * rangos de fechas de cada período, los porcentajes de comparación y los textos.
 */
import type { Agrupar, AnalyticsPyme, IntervaloEvolucion, Puntualidad } from "./types-pyme";

export type Rango = "hoy" | "semana" | "mes" | "anio" | "todo";

export const RANGOS: { id: Rango; label: string }[] = [
  { id: "hoy", label: "Hoy" },
  { id: "semana", label: "Semana" },
  { id: "mes", label: "Mes" },
  { id: "anio", label: "Año" },
  { id: "todo", label: "Todo" },
];

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const M3 = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

/** "YYYY-MM-DD" → partes, sin pasar por la zona horaria del navegador. */
function partes(f: string): [number, number, number] {
  const [y, m, d] = f.split("-").map(Number);
  return [y, m, d];
}
function iso(y: number, m: number, d: number): string {
  const x = new Date(Date.UTC(y, m - 1, d, 12));
  return x.toISOString().slice(0, 10);
}
function diaSemana(f: string): number {
  const [y, m, d] = partes(f);
  return new Date(Date.UTC(y, m - 1, d, 12)).getUTCDay();
}
function sumar(f: string, dias: number): string {
  const [y, m, d] = partes(f);
  return iso(y, m, d + dias);
}

export interface Periodo {
  /** `null` en "Todo" (desde la creación de la PyME). */
  desde: string | null;
  hasta: string;
  agrupar: Agrupar;
  /** Título grande: "Diciembre de 2026", "Semana del 8 dic al 14 dic", "Hoy, lun 14 de diciembre". */
  label: string;
  /** Para el eje X del gráfico: "Día de diciembre", "Mes de 2026". */
  ejeX: string;
  /** El período contiene a hoy. */
  enCurso: boolean;
}

/**
 * Rango de fechas del período elegido, `off` períodos para atrás (negativo) o adelante.
 * La semana va de lunes a domingo. `hoy` es la fecha de Argentina ("YYYY-MM-DD").
 */
export function periodo(rango: Rango, off: number, hoy: string): Periodo {
  const [Y, M, D] = partes(hoy);
  if (rango === "hoy") {
    const f = iso(Y, M, D + off);
    const [, m, d] = partes(f);
    return {
      desde: f,
      hasta: f,
      agrupar: "dia",
      label: `${off === 0 ? "Hoy, " : ""}${DIAS[diaSemana(f)]} ${d} de ${MESES[m - 1]}`,
      ejeX: "Día",
      enCurso: off === 0,
    };
  }
  if (rango === "semana") {
    const lun = sumar(hoy, -((diaSemana(hoy) + 6) % 7) + 7 * off);
    const dom = sumar(lun, 6);
    const [, m1, d1] = partes(lun);
    const [, m2, d2] = partes(dom);
    return {
      desde: lun,
      hasta: dom,
      agrupar: "dia",
      label: `Semana del ${d1} ${M3[m1 - 1]} al ${d2} ${M3[m2 - 1]}`,
      ejeX: "Día de la semana",
      enCurso: lun <= hoy && hoy <= dom,
    };
  }
  if (rango === "mes") {
    const ini = iso(Y, M + off, 1);
    const [y, m] = partes(ini);
    const fin = iso(y, m + 1, 0);
    return {
      desde: ini,
      hasta: fin,
      agrupar: "dia",
      label: `${MESES[m - 1][0].toUpperCase()}${MESES[m - 1].slice(1)} de ${y}`,
      ejeX: `Día de ${MESES[m - 1]}`,
      enCurso: ini <= hoy && hoy <= fin,
    };
  }
  if (rango === "anio") {
    const y = Y + off;
    return {
      desde: `${y}-01-01`,
      hasta: `${y}-12-31`,
      agrupar: "mes",
      label: `Año ${y}`,
      ejeX: `Mes de ${y}`,
      enCurso: y === Y,
    };
  }
  return { desde: null, hasta: hoy, agrupar: "mes", label: "Todo", ejeX: "Mes", enCurso: true };
}

/** "8 dic" a partir de "2026-12-08". */
export function fechaCorta(f: string): string {
  const [, m, d] = partes(f);
  return `${d} ${M3[m - 1]}`;
}

/** "2 dic 2026" a partir de un ISO con hora, en Argentina. */
export function fechaViaje(isoConHora: string): string {
  const f = new Date(isoConHora).toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" });
  const [y, m, d] = partes(f);
  return `${d} ${M3[m - 1]} ${y}`;
}

/** Texto del período anterior que arma el back (mismo largo, justo antes): "el 31 oct al 30 nov". */
export function textoAnterior(desde: string, hasta: string): string {
  return desde === hasta ? `el ${fechaCorta(desde)}` : `el ${fechaCorta(desde)} al ${fechaCorta(hasta)}`;
}

export function plata(n: number): string {
  return "$" + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** "$1,2 M", "$750 mil", "$0" para el eje del gráfico. */
export function plataCorta(n: number): string {
  if (n >= 1_000_000) return "$" + (n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(".", ",") + " M";
  if (n >= 1000) return "$" + Math.round(n / 1000) + " mil";
  return "$" + Math.round(n);
}

export function duracion(min: number | null): string {
  if (min === null) return "—";
  return `${Math.floor(min / 60)} h ${String(Math.round(min % 60)).padStart(2, "0")} min`;
}

/** Puntualidad en % sobre los iniciados con dato (A_TIEMPO / con llegada registrada). `null` sin datos. */
export function puntualidadPct(p: Puntualidad): number | null {
  const medidos = p.A_TIEMPO + p.TARDE + p.MUY_TARDE;
  return medidos ? Math.round((100 * p.A_TIEMPO) / medidos) : null;
}

/** Viajes asignados o confirmados que todavía no arrancaron. */
export function pendientes(a: Pick<AnalyticsPyme, "por_estado">): number {
  return (a.por_estado.ASIGNADO ?? 0) + (a.por_estado.CONFIRMADO ?? 0);
}

export function cancelacionPct(tasa: number | null): number | null {
  return tasa === null ? null : Math.round(tasa * 100);
}

/**
 * Comparación contra el período anterior: "↓ 15 % vs. el 1 nov al 30 nov ($4.947.500)".
 * `pp` = diferencia en puntos (para porcentajes).
 */
export function comparar(
  actual: number | null,
  anterior: number | null | undefined,
  fmt: (v: number) => string,
  vs: string | null,
  unidad: "%" | "pp" = "%"
): string {
  if (vs === null || anterior === null || anterior === undefined || actual === null) return "Sin período anterior para comparar";
  if (unidad === "pp") {
    const d = actual - anterior;
    if (d === 0) return `Igual que ${vs} (${fmt(anterior)})`;
    return `${d > 0 ? "↑" : "↓"} ${Math.abs(d)} ${Math.abs(d) === 1 ? "punto" : "puntos"} vs. ${vs} (${fmt(anterior)})`;
  }
  if (!anterior) return `vs. ${vs}: ${fmt(anterior)}`;
  const d = Math.round((100 * (actual - anterior)) / anterior);
  if (d === 0) return `Igual que ${vs} (${fmt(anterior)})`;
  return `${d > 0 ? "↑" : "↓"} ${Math.abs(d)} % vs. ${vs} (${fmt(anterior)})`;
}

/** Escala del eje Y: cuatro pasos "redondos" que cubren el máximo. */
export function ejes(max: number, entero = false): { paso: number; tope: number } {
  const crudo = Math.max(max, 1) / 4;
  const p = Math.pow(10, Math.floor(Math.log10(crudo)));
  let paso = [1, 2, 2.5, 5, 10].map((m) => m * p).find((v) => v >= crudo) ?? crudo;
  if (entero) paso = Math.max(1, Math.ceil(paso));
  return { paso, tope: paso * 4 };
}

/** Etiqueta del eje X de cada intervalo: el día del mes, el día de la semana o el mes. */
export function etiquetaIntervalo(iv: IntervaloEvolucion, agrupar: Agrupar, rango: Rango): { corta: string; larga: string } {
  const [y, m, d] = partes(iv.desde);
  if (agrupar === "mes") {
    return { corta: rango === "todo" ? `${M3[m - 1]} ${String(y).slice(2)}` : M3[m - 1], larga: `${MESES[m - 1]} ${y}` };
  }
  if (agrupar === "semana") return { corta: iv.etiqueta, larga: `${fechaCorta(iv.desde)} al ${fechaCorta(iv.hasta)}` };
  if (rango === "semana") return { corta: `${DIAS[diaSemana(iv.desde)]} ${d}`, larga: `${DIAS[diaSemana(iv.desde)]} ${d} ${M3[m - 1]}` };
  return { corta: String(d), larga: `${DIAS[diaSemana(iv.desde)]} ${d} de ${MESES[m - 1]}` };
}

/** Acumulados para el gráfico de avance. */
export function acumular(ev: Pick<IntervaloEvolucion, "solicitados" | "finalizados">[]): { s: number; f: number }[] {
  let s = 0;
  let f = 0;
  return ev.map((iv) => {
    s += iv.solicitados;
    f += iv.finalizados;
    return { s, f };
  });
}

/** Saludo: cambia en cada visita. */
export function saludo(nombre: string, hora: number, azar: number): string {
  const porHora = hora < 13 ? "Buen día" : hora < 20 ? "Buenas tardes" : "Buenas noches";
  const frases = [`${porHora}, ${nombre}`, `Hola, ${nombre}`, `Qué bueno verte, ${nombre}`, `¿Cómo viene la semana, ${nombre}?`];
  return frases[Math.min(frases.length - 1, Math.floor(azar * frases.length))];
}

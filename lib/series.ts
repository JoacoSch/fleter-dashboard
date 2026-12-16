import type { EstadoSerie, FrecuenciaSerie, Serie } from "./types-pyme";

/**
 * Presentación de las series de viajes (Paso 4). Las fechas de los viajes las genera el
 * backend; acá sólo se arma el texto de la recurrencia y los límites del formulario.
 */

export const ZONA_AR = "America/Argentina/Buenos_Aires";

/** 1 = lunes … 7 = domingo, como el contrato. */
/** `largo` va en plural ("todos los sábados"); `nombre` es el singular para un selector. */
export const DIAS: { n: number; corto: string; nombre: string; largo: string }[] = [
  { n: 1, corto: "Lun", nombre: "Lunes", largo: "lunes" },
  { n: 2, corto: "Mar", nombre: "Martes", largo: "martes" },
  { n: 3, corto: "Mié", nombre: "Miércoles", largo: "miércoles" },
  { n: 4, corto: "Jue", nombre: "Jueves", largo: "jueves" },
  { n: 5, corto: "Vie", nombre: "Viernes", largo: "viernes" },
  { n: 6, corto: "Sáb", nombre: "Sábado", largo: "sábados" },
  { n: 7, corto: "Dom", nombre: "Domingo", largo: "domingos" },
];

export const FRECUENCIA_LABEL: Record<FrecuenciaSerie, string> = {
  DIARIA: "Todos los días",
  DIAS_SEMANA: "Algunos días de la semana",
  SEMANAL: "Una vez por semana",
  MENSUAL: "Una vez por mes",
};

export const ESTADO_SERIE_LABEL: Record<EstadoSerie, string> = {
  ACTIVA: "Activa",
  CANCELADA: "Cancelada",
  BORRADA: "Borrada",
};

/** Ventana máxima de una serie y anticipación máxima de `fecha_desde` (contrato). */
export const VENTANA_MAX_DIAS = 30;
export const DESDE_MAX_DIAS = 90;

function juntar(xs: string[]): string {
  if (xs.length <= 1) return xs[0] ?? "";
  return `${xs.slice(0, -1).join(", ")} y ${xs[xs.length - 1]}`;
}

/** "Todos los días a las 09:00", "Lunes, miércoles y viernes a las 09:00", "El día 15 de cada mes…". */
export function describirRecurrencia(
  s: Pick<Serie, "frecuencia" | "hora" | "dias_semana" | "dia_semana" | "dia_mes">
): string {
  const hora = `a las ${s.hora}`;
  const largo = (n: number) => DIAS.find((d) => d.n === n)?.largo ?? String(n);
  switch (s.frecuencia) {
    case "DIARIA":
      return `Todos los días ${hora}`;
    case "DIAS_SEMANA": {
      const dias = [...(s.dias_semana ?? [])].sort((a, b) => a - b).map(largo);
      const txt = juntar(dias);
      return `${txt.charAt(0).toUpperCase()}${txt.slice(1)} ${hora}`;
    }
    case "SEMANAL":
      return s.dia_semana ? `Todos los ${largo(s.dia_semana)} ${hora}` : `Una vez por semana ${hora}`;
    case "MENSUAL":
      return s.dia_mes ? `El día ${s.dia_mes} de cada mes ${hora}` : `Una vez por mes ${hora}`;
  }
}

/** Fecha de hoy en Argentina, "YYYY-MM-DD". */
export function hoyAR(ahora: Date = new Date()): string {
  return ahora.toLocaleDateString("en-CA", { timeZone: ZONA_AR });
}

/** Suma días a una fecha "YYYY-MM-DD" (calendario, sin zona horaria). */
export function sumarDias(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** "11/10" a partir de "2026-10-11", sin pasar por la zona horaria del navegador. */
export function fmtFechaCorta(fecha: string): string {
  const [, m, d] = fecha.split("-");
  return `${Number(d)}/${Number(m)}`;
}

/** Día de la semana de una fecha "YYYY-MM-DD": 1 = lunes … 7 = domingo (como `dias_semana`). */
export function diaSemanaISO(fecha: string): number {
  const d = new Date(`${fecha}T12:00:00Z`).getUTCDay();
  return d === 0 ? 7 : d;
}

/** Repetición elegida en "Programar una serie". "Semana por medio" no existe en el back. */
export type Repeticion = { tipo: "semana"; dias: number[] } | { tipo: "mes"; dias: number[] };

/**
 * Vista previa de las fechas de la serie entre `desde` y `hasta` (inclusive, como el back). Con días
 * del mes, el 29, 30 o 31 en un mes que no lo tiene va al último día (`FIN_DE_MES` en el back). Es
 * sólo para mostrar: los viajes reales salen de la respuesta de `POST /series`.
 */
export function fechasDeSerie(r: Repeticion, desde: string, hasta: string): string[] {
  const out: string[] = [];
  for (let f = desde; f <= hasta; f = sumarDias(f, 1)) {
    if (r.tipo === "semana") {
      if (r.dias.includes(diaSemanaISO(f))) out.push(f);
      continue;
    }
    const [y, m, d] = f.split("-").map(Number);
    const ultimo = new Date(Date.UTC(y, m, 0)).getUTCDate();
    // Un viaje por día elegido: el 31 en un mes de 30 cae el 30 (y puede sumarse al 30 elegido).
    for (const dia of r.dias) if (Math.min(dia, ultimo) === d) out.push(f);
  }
  return out;
}

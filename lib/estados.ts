import type { EstadoViaje } from "./types-admin";

/**
 * Etiqueta corta de cada estado del viaje, para badges `.status`.
 * Fuente única: hasta ahora este mapa estaba duplicado en cinco páginas y cada
 * copia se olvidaba de algún estado. La clase CSS del badge es el nombre crudo
 * del estado (ver `.status.<ESTADO>` en globals.css).
 */
export const ESTADO_LABEL: Record<EstadoViaje, string> = {
  ASIGNADO: "ASIGNADO",
  CONFIRMADO: "CONFIRMADO",
  RECHAZADO: "RECHAZADO",
  VENCIDO: "VENCIDO",
  BUSCANDO_CONDUCTOR: "BUSCANDO",
  RESERVADO_POR_EMPRESA: "RESERVADO",
  CONDUCTOR_ASIGNADO: "ASIGNADO",
  EN_CAMINO_A_ORIGEN: "EN CAMINO",
  CARGANDO: "CARGANDO",
  EN_RUTA: "EN RUTA",
  // Desde el Paso 3, en un viaje de PyME `DESCARGANDO` es "en una parada" (carga o descarga).
  DESCARGANDO: "EN PARADA",
  FINALIZADO: "ENTREGADO",
  CANCELADO: "CANCELADO",
};

/**
 * Variante en gerundio, para el panel de viaje activo donde el estado se lee
 * como una acción en curso y no como una etiqueta.
 */
export const ESTADO_LABEL_ACTIVO: Record<EstadoViaje, string> = {
  ASIGNADO: "Esperando confirmación del chofer",
  CONFIRMADO: "Confirmado por el chofer",
  RECHAZADO: "Rechazado por el chofer",
  VENCIDO: "Vencido",
  BUSCANDO_CONDUCTOR: "Buscando chofer",
  RESERVADO_POR_EMPRESA: "Reservado por la empresa",
  CONDUCTOR_ASIGNADO: "Conductor asignado",
  EN_CAMINO_A_ORIGEN: "En camino al origen",
  CARGANDO: "Cargando",
  EN_RUTA: "En ruta",
  DESCARGANDO: "En una parada",
  FINALIZADO: "Entregado",
  CANCELADO: "Cancelado",
};

/** Estados en los que el viaje ya no admite transiciones. */
export const ESTADOS_TERMINALES: EstadoViaje[] = [
  "FINALIZADO",
  "CANCELADO",
  "RECHAZADO",
  "VENCIDO",
];

/** Estados en los que el viaje está físicamente en curso (hay GPS y tracking). */
export const ESTADOS_EN_CURSO: EstadoViaje[] = [
  "EN_CAMINO_A_ORIGEN",
  "CARGANDO",
  "EN_RUTA",
  "DESCARGANDO",
];

/**
 * Estados de un viaje que ya tiene quién lo haga pero todavía no arrancó. No
 * son "en curso": un viaje aceptado para el jueves no se sigue en vivo el lunes.
 */
export const ESTADOS_PROXIMOS: EstadoViaje[] = [
  "ASIGNADO",
  "CONFIRMADO",
  "RESERVADO_POR_EMPRESA",
  "CONDUCTOR_ASIGNADO",
];

/** ¿El viaje está físicamente en curso? Única regla para banner, nav y tracking. */
export function esEnCurso(estado: string | null | undefined): boolean {
  return ESTADOS_EN_CURSO.includes(estado as EstadoViaje);
}

/** ¿El viaje está asignado o reservado pero todavía no se inició? */
export function esProximo(estado: string | null | undefined): boolean {
  return ESTADOS_PROXIMOS.includes(estado as EstadoViaje);
}

/**
 * ¿El viaje terminó con entrega? El estado del VIAJE es `FINALIZADO`.
 * `ENTREGADO` es el estado de una PARADA — no confundirlos: durante un tiempo
 * el front comparó el viaje contra "ENTREGADO" y, como los fixtures MOCK lo
 * replicaban, el dashboard daba todo cero contra el backend real.
 */
export function esFinalizado(estado: string | null | undefined): boolean {
  return estado === "FINALIZADO";
}

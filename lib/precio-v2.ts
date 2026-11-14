import { formatARS } from "./utils";
import type {
  AccesoParada,
  CerradoPor,
  DatosDeclarados,
  DatosParadaDeclarados,
  FuentePeajes,
  MetodoPago,
  OperacionParada,
  TipoCarga,
  TipoServicio,
} from "./types-pyme";

/**
 * Etiquetas del Precio v2 y del cierre (Tarea 5). Sólo textos: el precio lo calcula el backend
 * (`OPEN.md` → D2, cerrada el 13-11-2026). La web no estima, no suma IVA ni peajes.
 */

export const SERVICIO_LABEL: Record<TipoServicio, string> = {
  LIVIANO: "Liviano",
  EQUIPO: "Equipo (con 2 ayudantes)",
  CAMION: "Camión",
};

export const SERVICIO_HINT: Record<TipoServicio, string> = {
  LIVIANO: "Utilitario o furgón. Hasta 1 ayudante.",
  EQUIPO: "Mudanza o carga pesada: siempre van 2 ayudantes.",
  CAMION: "Camión. Hasta 1 ayudante.",
};

/** Máximo de ayudantes declarables por servicio. EQUIPO: siempre 2 (otro valor → 400). */
export const AYUDANTES_MAX: Record<TipoServicio, number> = { LIVIANO: 1, EQUIPO: 2, CAMION: 1 };

export const CARGA_LABEL: Record<TipoCarga, string> = {
  GENERAL: "General",
  REFRIGERADA: "Refrigerada",
  PELIGROSA: "Peligrosa",
  FRAGIL: "Frágil",
};

export const ACCESO_LABEL: Record<AccesoParada, string> = {
  PLANTA_BAJA: "Planta baja",
  ESCALERA: "Escalera",
  ASCENSOR: "Ascensor",
};

export const OPERACION_LABEL: Record<OperacionParada, string> = {
  CARGA: "Carga",
  DESCARGA: "Descarga",
  CARGA_Y_DESCARGA: "Carga y descarga",
};

export const FUENTE_PEAJES_LABEL: Record<FuentePeajes, string> = {
  PYME: "declarados por tu PyME",
  GOOGLE: "calculados con Google",
  NINGUNA: "sin peajes",
};

export const METODO_PAGO_LABEL: Record<MetodoPago, string> = {
  EFECTIVO: "Efectivo",
  TRANSFERENCIA: "Transferencia",
  OTRO: "Otro",
};

export const CERRADO_POR_LABEL: Record<CerradoPor, string> = {
  CHOFER: "Lo cerró el chofer",
  ORGANIZACION: "Lo finalizó tu PyME",
  AUTOMATICO: "Se cerró automáticamente",
};

export const FUENTE_KM_LABEL: Record<string, string> = {
  GPS: "km medidos por GPS",
  ESTIMADA: "km estimados (el GPS no alcanzó)",
  ESTIMADA_PARCIAL: "km estimados hasta la última parada visitada",
};

/** Lo que exige el backend: escalera → al menos 1 ayudante o servicio EQUIPO. */
export function errorEscalera(servicio: TipoServicio, ayudantes: number, hayEscalera: boolean): string | null {
  if (!hayEscalera || servicio === "EQUIPO" || ayudantes >= 1) return null;
  return "Si alguna parada tiene acceso por escalera, el viaje necesita al menos 1 ayudante o el servicio Equipo.";
}

/** Servicio, ayudantes y factura en una línea ("Liviano · 1 ayudante · factura A"), o `null` si no se declaró. */
export function textoServicio(v: DatosDeclarados): string | null {
  if (!v.tipo_servicio) return null;
  const partes = [SERVICIO_LABEL[v.tipo_servicio]];
  if (v.ayudantes) partes.push(`${v.ayudantes} ayudante${v.ayudantes !== 1 ? "s" : ""}`);
  if (v.factura_a) partes.push("factura A");
  return partes.join(" · ");
}

/** Lo declarado de la carga, como pares etiqueta/valor (sólo lo que vino). */
export function cargaDeclarada(v: DatosDeclarados): [string, string][] {
  const filas: [string, string | null][] = [
    ["Tipo de carga", v.tipo_carga ? CARGA_LABEL[v.tipo_carga] : null],
    ["Bultos", v.bultos != null ? String(v.bultos) : null],
    ["Peso", v.peso_kg != null ? `${v.peso_kg.toLocaleString("es-AR")} kg` : null],
    ["Volumen", v.volumen_m3 != null ? `${v.volumen_m3.toLocaleString("es-AR")} m³` : null],
    ["Pallets", v.pallets != null ? String(v.pallets) : null],
    ["Valor declarado", v.valor_declarado != null ? formatARS(v.valor_declarado) : null],
  ];
  return filas.filter((x): x is [string, string] => x[1] != null);
}

/** Acceso, pisos y operación de una parada en una línea, o "" si no se declaró nada. */
export function textoParadaDeclarada(p: DatosParadaDeclarados): string {
  return [
    p.acceso ? `${ACCESO_LABEL[p.acceso]}${p.pisos ? ` · ${p.pisos} piso${p.pisos !== 1 ? "s" : ""}` : ""}` : null,
    p.operacion ? OPERACION_LABEL[p.operacion] : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

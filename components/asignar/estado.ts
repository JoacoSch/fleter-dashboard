import type { ParadaForm } from "@/components/ParadasEditor";
import { hayEscalera, paradasAEnvio, validarParadas } from "@/components/ParadasEditor";
import {
  armarDescripcion,
  DESCRIPCION_MAX,
  fechaHoraAR,
  kgDesdePeso,
  leerDescripcion,
  MOTIVO_MAX,
  partesAR,
  pesoDesdeKg,
  type PesoId,
  type QueEs,
} from "@/lib/asignar";
import { errorEscalera } from "@/lib/precio-v2";
import type { DatosDeclarados, Lugar, ParadaNueva, TipoCarga, TipoServicio, ViajePyme } from "@/lib/types-pyme";

export const PASOS = ["chofer", "cuando", "recorrido", "servicio", "carga"] as const;
export type Paso = (typeof PASOS)[number];
/** Después de la carga: "¿Algo para el chofer?" (motivo e indicaciones, obligatorios en el back). */
export type Vista = Paso | "notas";

export const NOMBRE_PASO: Record<Paso, string> = {
  chofer: "Chofer",
  cuando: "Día y hora",
  recorrido: "Recorrido",
  servicio: "Servicio",
  carga: "Carga",
};

export const PREGUNTA: Record<Vista, string> = {
  chofer: "¿Quién lo lleva?",
  cuando: "¿Cuándo?",
  recorrido: "¿De dónde a dónde?",
  servicio: "¿Qué vehículo?",
  carga: "¿Qué llevás?",
  notas: "¿Algo para el chofer?",
};

export interface EstadoAsignar {
  chofer: number | null;
  fecha: string | null;
  hora: number | null;
  minuto: number | null;
  paradas: ParadaForm[];
  servicio: TipoServicio | null;
  ayudantes: number | null;
  queEs: QueEs[];
  bultos: number;
  peso: PesoId | "";
  pesoOtro: string;
  cuidados: TipoCarga | "";
  /** La carga se completó o se salteó. */
  cargaVista: boolean;
  motivo: string;
  indicaciones: string;
  facturaA: boolean;
}

let idParada = 100;
export const nuevaParada = (): ParadaForm => ({ id: ++idParada, direccion: "", lat: null, lng: null });

export function estadoVacio(facturaA: boolean): EstadoAsignar {
  return {
    chofer: null,
    fecha: null,
    hora: null,
    minuto: null,
    paradas: [nuevaParada(), nuevaParada()],
    servicio: null,
    ayudantes: null,
    queEs: [],
    bultos: 0,
    peso: "",
    pesoOtro: "",
    cuidados: "",
    cargaVista: false,
    motivo: "",
    indicaciones: "",
    facturaA,
  };
}

/** Parada a partir de un lugar guardado: el acceso y los pisos por defecto del lugar. */
export function paradaDeLugar(l: Lugar, operacion: "CARGA" | "DESCARGA", id: number): ParadaForm {
  const acceso = l.acceso_por_defecto ?? "PLANTA_BAJA";
  return {
    id,
    direccion: l.direccion,
    lat: l.lat,
    lng: l.lng,
    id_lugar: l.id_lugar,
    nombreLugar: l.nombre,
    acceso,
    pisos: acceso === "PLANTA_BAJA" ? "" : String(l.pisos_por_defecto ?? 1),
    operacion,
  };
}

/** El estado de "Editar" con todo lo del viaje cargado. */
export function estadoDeViaje(v: ViajePyme, lugares: Lugar[]): EstadoAsignar {
  const { fecha, hora, minuto } = partesAR(v.fecha_programada);
  const { queEs, indicaciones } = leerDescripcion(v.descripcion);
  const { peso, otro } = pesoDesdeKg(v.peso_kg);
  const paradas = [...v.paradas]
    .sort((a, b) => a.orden - b.orden)
    .map((p, i): ParadaForm => {
      const base: ParadaForm = {
        id: i + 1,
        lat: p.latitud,
        lng: p.longitud,
        direccion: p.direccion ?? "",
        acceso: p.acceso ?? "",
        pisos: p.pisos != null ? String(p.pisos) : "",
        operacion: p.operacion ?? "",
      };
      // Mandar `{ id_lugar }` vuelve a copiar el lugar. Sólo se conserva el vínculo si el lugar sigue
      // activo y en el mismo punto: si lo movieron después, guardar no tiene que mover esta parada.
      const l = lugares.find((x) => x.id_lugar === p.id_lugar);
      return l && l.lat === p.latitud && l.lng === p.longitud ? { ...base, id_lugar: l.id_lugar, nombreLugar: l.nombre } : base;
    });
  const servicio = v.tipo_servicio ?? null;
  return {
    chofer: v.id_conductor,
    fecha,
    hora,
    minuto,
    paradas,
    servicio,
    ayudantes: servicio === "EQUIPO" ? 2 : servicio ? (v.ayudantes ?? 0) : null,
    queEs,
    bultos: v.bultos ?? 0,
    peso,
    pesoOtro: otro,
    cuidados: v.tipo_carga ?? "",
    cargaVista: true,
    motivo: v.motivo ?? "",
    indicaciones,
    facturaA: v.factura_a ?? false,
  };
}

export function pasoListo(e: EstadoAsignar, p: Paso): boolean {
  switch (p) {
    case "chofer":
      return e.chofer != null;
    case "cuando":
      return e.fecha != null && e.hora != null && e.minuto != null;
    case "recorrido":
      return e.paradas.length >= 2 && validarParadas(e.paradas) === null;
    case "servicio":
      return e.servicio != null && e.ayudantes != null && !errorEscalera(e.servicio, e.ayudantes, hayEscalera(e.paradas));
    case "carga":
      return e.cargaVista;
  }
}

export function notasListas(e: EstadoAsignar): boolean {
  const desc = armarDescripcion(e.queEs, e.indicaciones);
  return e.motivo.trim().length > 0 && e.motivo.trim().length <= MOTIVO_MAX && e.indicaciones.trim().length > 0 && desc.length <= DESCRIPCION_MAX;
}

/** Lo declarado (servicio y carga). Al crear, lo vacío no se manda; al editar va `null` (borra). */
export function declarados(e: EstadoAsignar, modo: "crear" | "editar"): DatosDeclarados {
  const vacio = modo === "editar" ? null : undefined;
  const out: DatosDeclarados = {
    tipo_servicio: e.servicio ?? vacio,
    ayudantes: e.servicio === "EQUIPO" ? 2 : (e.ayudantes ?? vacio),
    factura_a: e.facturaA,
    tipo_carga: e.cuidados || vacio,
    bultos: e.bultos > 0 ? e.bultos : vacio,
    peso_kg: kgDesdePeso(e.peso, e.pesoOtro) ?? vacio,
  };
  for (const k of Object.keys(out) as (keyof DatosDeclarados)[]) if (out[k] === undefined) delete out[k];
  return out;
}

export interface CuerpoViaje extends DatosDeclarados {
  fecha_programada: string;
  paradas: ParadaNueva[];
  motivo: string;
  descripcion: string;
}

/** Body de crear o editar (sin el chofer). Requiere los pasos completos. */
export function cuerpo(e: EstadoAsignar, modo: "crear" | "editar"): CuerpoViaje {
  return {
    ...declarados(e, modo),
    fecha_programada: fechaHoraAR(e.fecha!, e.hora!, e.minuto!),
    paradas: paradasAEnvio(e.paradas),
    motivo: e.motivo.trim(),
    descripcion: armarDescripcion(e.queEs, e.indicaciones),
  };
}

/** Body de `estimar-precio`, o `null` si todavía no alcanza (chofer, día y hora, recorrido y servicio). */
export function cuerpoEstimar(e: EstadoAsignar): (DatosDeclarados & { paradas: ParadaNueva[]; fecha_programada?: string }) | null {
  if (!(["chofer", "cuando", "recorrido", "servicio"] as const).every((p) => pasoListo(e, p))) return null;
  return {
    ...declarados(e, "crear"),
    paradas: paradasAEnvio(e.paradas),
    fecha_programada: fechaHoraAR(e.fecha!, e.hora!, e.minuto!),
  };
}

/** "Cajas · 12 bultos · 100 kg · frágil" para el recibo. */
export function resumenCarga(e: EstadoAsignar): string {
  const partes: string[] = [];
  if (e.queEs.length) partes.push(e.queEs.join(", "));
  if (e.bultos) partes.push(`${e.bultos} ${e.bultos === 1 ? "bulto" : "bultos"}`);
  const kg = kgDesdePeso(e.peso, e.pesoOtro);
  if (kg) partes.push(e.peso === "mas" ? `${kg.toLocaleString("es-AR")} kg` : `hasta ${kg.toLocaleString("es-AR")} kg`);
  if (e.cuidados && e.cuidados !== "GENERAL") partes.push(e.cuidados === "FRAGIL" ? "frágil" : e.cuidados === "REFRIGERADA" ? "refrigerado" : "peligrosa");
  return partes.join(" · ");
}

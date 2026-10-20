import type { EstadoViaje } from "./types-admin";

/** Contrato "modelo nuevo" (Pasos 1 a 4): ver `context/api-contracts/context.md`. */

export type EstadoOrganizacion = "TRIAL" | "ACTIVA" | "SUSPENDIDA";
export type RolOrganizacion = "RESPONSABLE" | "MIEMBRO";
export type TipoInvitacion = "MIEMBRO" | "CHOFER";

/** Lo que devuelve `GET /api/auth/me` para un CLIENTE (`organizacion`). */
export interface OrganizacionResumen {
  id_organizacion: number;
  nombre: string;
  estado: EstadoOrganizacion;
  rol: RolOrganizacion;
}

export interface Organizacion {
  id_organizacion: number;
  nombre: string;
  cuit: string;
  razon_social: string | null;
  direccion: string | null;
  estado: EstadoOrganizacion;
  creado_en: string;
  actualizado_en: string;
  mi_rol: RolOrganizacion;
}

export interface Miembro {
  id_usuario: number;
  nombre: string;
  apellido: string;
  email: string;
  telefono: string | null;
  rol: RolOrganizacion;
  fecha_alta: string;
}

/** `codigo` sólo viene en la respuesta de creación y no se puede volver a pedir. */
export interface InvitacionCreada {
  id_invitacion: number;
  tipo: TipoInvitacion;
  codigo: string;
  fecha_creacion: string;
  fecha_vencimiento: string;
}

export interface InvitacionPendiente {
  id_invitacion: number;
  tipo: TipoInvitacion;
  fecha_creacion: string;
  fecha_vencimiento: string;
  creada_por: { id_usuario: number; nombre: string; apellido: string };
}

export interface VehiculoChofer {
  id_vehiculo: number;
  patente: string;
  marca: string;
  modelo: string;
  anio: number;
  color: string;
  tipo_vehiculo: string;
  condiciones: string[];
}

export interface Chofer {
  id_conductor: number;
  id_usuario: number;
  nombre: string;
  apellido: string;
  telefono: string | null;
  fecha_alta: string;
  metodo_cobro: "CALCULO_PLATAFORMA";
  vehiculos: VehiculoChofer[];
}

export interface CanjeCliente {
  mensaje: string;
  tipo: "MIEMBRO";
  organizacion: OrganizacionResumen;
}

export interface CanjeChofer {
  mensaje: string;
  tipo: "CHOFER";
  organizacion: { id_organizacion: number; nombre: string };
}

export interface OrganizacionDeChofer {
  id_organizacion: number;
  nombre: string;
  fecha_alta: string;
}

export type CausaCancelacion = "CHOFER" | "ORGANIZACION" | "ADMIN" | "DESVINCULACION";

/**
 * Tiempos de una parada (Paso 3). Los `*_min` son minutos; `manejo_*` y `distancia_*` son del tramo
 * que **llega** a esta parada (`null` en la primera). `diferencia_min` = llegada real − estimada
 * (positivo = tarde). Opcionales: los viajes anteriores al Paso 3 no los traen.
 */
export interface TiemposParada {
  llegada_estimada?: string | null;
  salida_estimada?: string | null;
  llegada_real?: string | null;
  salida_real?: string | null;
  peon_estimado_min?: number | null;
  manejo_estimado_min?: number | null;
  distancia_estimada_km?: number | null;
  peon_real_min?: number | null;
  manejo_real_min?: number | null;
  diferencia_min?: number | null;
}

/** Nombre actual del lugar guardado del que salió la parada. Sólo lo ve la PyME (Paso 4). */
export interface LugarDeParada {
  id_lugar: number;
  nombre: string;
  activo: boolean;
}

export interface ParadaPyme extends TiemposParada {
  id_parada: number;
  id_viaje: number;
  orden: number;
  direccion: string | null;
  latitud: number;
  longitud: number;
  estado: "PENDIENTE" | "ENTREGADO";
  fecha_entrega: string | null;
  /** Sólo PyME; el chofer nunca recibe `id_lugar` ni `lugar`. */
  id_lugar?: number | null;
  lugar?: LugarDeParada | null;
}

/** Bloque `estimado` / `real` de un viaje (Paso 3), en horas y km. */
export interface TiemposViaje {
  manejo_horas: number;
  peon_horas: number;
  total_horas: number;
  distancia_km: number | null;
}

export interface HistorialEstado {
  id_historial: number;
  id_viaje: number;
  estado: EstadoViaje;
  fecha: string;
  id_usuario: number | null;
  origen: "CLIENTE" | "CONDUCTOR" | "ADMIN" | "SISTEMA";
}

/** Viaje de PyME tal como lo devuelven las listas y el detalle (recortado a lo que usa la web). */
export interface ViajePyme {
  id_viaje: number;
  id_organizacion: number;
  id_conductor: number | null;
  id_vehiculo: number | null;
  estado: EstadoViaje;
  zona: string;
  fecha_programada: string;
  descripcion: string | null;
  precio_estimado: number | null;
  precio_real: number | null;
  metodo_cobro: "CALCULO_PLATAFORMA";
  fecha_confirmacion: string | null;
  fecha_rechazo: string | null;
  fecha_inicio: string | null;
  causa_cancelacion: CausaCancelacion | null;
  motivo_cancelacion: string | null;
  puntualidad_inicio: string | null;
  paradas: ParadaPyme[];
  organizacion: { id_organizacion: number; nombre: string; cuit: string };
  creador: { id_usuario: number; nombre: string; apellido: string };
  conductor: {
    id_conductor: number;
    id_usuario: number;
    nombre: string;
    apellido: string;
    telefono: string | null;
  } | null;
  vehiculo: {
    id_vehiculo: number;
    patente: string;
    marca: string;
    modelo: string;
    anio: number;
    color: string;
    tipo_vehiculo: string;
  } | null;
  historial_estados: HistorialEstado[];
  condiciones_requeridas: string[];
  duracion_estimada: number | null;
  duracion_real: number | null;
  /** Paso 3. `null` en viajes anteriores. */
  estimado?: TiemposViaje | null;
  /** Paso 3. `null` mientras el viaje no terminó (o si nunca arrancó). */
  real?: TiemposViaje | null;
  /** Paso 4. `null` en un viaje suelto. */
  id_serie?: number | null;
  /** Fuente de verdad del vencimiento; el evento `viaje:vencido` es best-effort. */
  vencido: boolean;
  remito_url: string | null;
  /** Sólo en el detalle. `[lng, lat][]`. */
  ruta_planeada?: [number, number][] | null;
}

export type GrupoViajePyme = "activos" | "en_curso" | "historial";
export type GrupoViajeChofer = "asignados" | "confirmados" | "en_curso" | "historial";

export interface ParadaCoords {
  lat: number;
  lng: number;
  direccion?: string;
}

/** Una parada se manda con coordenadas o con un lugar guardado (Paso 4), nunca las dos cosas. */
export type ParadaNueva = ParadaCoords | { id_lugar: number };

/** Mínimo y máximo de paradas por viaje (`MAX_PARADAS_POR_VIAJE`, default 10, en el backend). */
export const MIN_PARADAS = 2;
export const MAX_PARADAS = 10;

/** Respuesta de desvincular (PyME o chofer). `series_borradas` es del Paso 4. */
export interface ResultadoDesvinculacion {
  mensaje: string;
  viajes_cancelados: number[];
  series_borradas?: number[];
}

// ── Lugares guardados (Paso 4) ─────────────────────────────────────────

export interface Lugar {
  id_lugar: number;
  id_organizacion: number;
  nombre: string;
  direccion: string;
  lat: number;
  lng: number;
  activo: boolean;
  creado_en: string;
  actualizado_en: string;
}

export interface LugarNuevo {
  nombre: string;
  direccion: string;
  lat: number;
  lng: number;
}

// ── Series de viajes (Paso 4) ──────────────────────────────────────────

export type FrecuenciaSerie = "DIARIA" | "DIAS_SEMANA" | "SEMANAL" | "MENSUAL";
export type EstadoSerie = "ACTIVA" | "CANCELADA" | "BORRADA";

export interface ParadaSerie {
  orden: number;
  lat: number;
  lng: number;
  direccion: string | null;
  id_lugar: number | null;
  lugar: LugarDeParada | null;
}

export interface Serie {
  id_serie: number;
  id_organizacion: number;
  id_creador?: number;
  id_conductor: number;
  conductor: { id_conductor: number; id_usuario: number; nombre: string; apellido: string } | null;
  frecuencia: FrecuenciaSerie;
  /** 1 = lunes … 7 = domingo. */
  dias_semana?: number[];
  dia_semana?: number | null;
  dia_mes?: number | null;
  /** "HH:MM", hora de Argentina. */
  hora: string;
  zona_horaria: string;
  /** "YYYY-MM-DD", fecha de Argentina. */
  fecha_desde: string;
  fecha_hasta: string;
  paradas?: ParadaSerie[];
  condiciones_requeridas?: string[];
  descripcion?: string | null;
  estado: EstadoSerie;
  fecha_baja?: string | null;
  creado_en?: string;
  actualizado_en?: string;
  /** Sólo en la lista. */
  resumen_viajes?: { total: number; por_estado: Partial<Record<EstadoViaje, number>> };
}

export interface SerieNueva {
  id_conductor: number;
  frecuencia: FrecuenciaSerie;
  dias_semana?: number[];
  dia_semana?: number;
  dia_mes?: number;
  hora: string;
  fecha_desde: string;
  fecha_hasta?: string;
  paradas: ParadaNueva[];
  /** Opcional en la API. La web ya no lo manda (19-10). */
  condiciones_requeridas?: string[];
  descripcion?: string;
}

export interface OcurrenciaSalteada {
  fecha: string;
  fecha_programada?: string;
  motivo: "PASADA" | "SIN_ANTICIPACION";
}

export interface OcurrenciaAjustada {
  fecha: string;
  motivo: "FIN_DE_MES";
}

export interface SerieCreada {
  serie: Serie;
  viajes: ViajePyme[];
  salteadas: OcurrenciaSalteada[];
  ajustadas: OcurrenciaAjustada[];
}

export interface SerieDetalle extends Serie {
  viajes: ViajePyme[];
}

/** Body de `POST /api/organizaciones/:id/viajes`. `zona` no se manda: la calcula el servidor. */
export interface NuevoViajePyme {
  id_conductor: number;
  fecha_programada: string;
  paradas: ParadaNueva[];
  /** Opcional en la API. La web ya no lo manda: las condiciones especiales se sacaron (19-10). */
  condiciones_requeridas?: string[];
  descripcion?: string;
}

/** Body de `PUT /api/organizaciones/:id/viajes/:idViaje`: sólo lo que cambia. */
export interface EdicionViajePyme {
  fecha_programada?: string;
  paradas?: ParadaNueva[];
  condiciones_requeridas?: string[];
  descripcion?: string | null;
}

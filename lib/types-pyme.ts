import type { EstadoViaje } from "./types-admin";

/** Contrato "modelo nuevo" (Pasos 1 y 2): ver `context/api-contracts/context.md`. */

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

export interface ParadaPyme {
  id_parada: number;
  id_viaje: number;
  orden: number;
  direccion: string | null;
  latitud: number;
  longitud: number;
  estado: "PENDIENTE" | "ENTREGADO";
  fecha_entrega: string | null;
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
  /** Fuente de verdad del vencimiento; el evento `viaje:vencido` es best-effort. */
  vencido: boolean;
  remito_url: string | null;
  /** Sólo en el detalle. `[lng, lat][]`. */
  ruta_planeada?: [number, number][] | null;
}

export type GrupoViajePyme = "activos" | "en_curso" | "historial";
export type GrupoViajeChofer = "asignados" | "confirmados" | "en_curso" | "historial";

export interface ParadaNueva {
  lat: number;
  lng: number;
  direccion?: string;
}

/** Body de `POST /api/organizaciones/:id/viajes`. `zona` no se manda: la calcula el servidor. */
export interface NuevoViajePyme {
  id_conductor: number;
  fecha_programada: string;
  paradas: ParadaNueva[];
  condiciones_requeridas: string[];
  descripcion?: string;
}

/** Body de `PUT /api/organizaciones/:id/viajes/:idViaje`: sólo lo que cambia. */
export interface EdicionViajePyme {
  fecha_programada?: string;
  paradas?: ParadaNueva[];
  condiciones_requeridas?: string[];
  descripcion?: string | null;
}

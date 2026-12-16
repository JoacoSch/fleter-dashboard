import type { EstadoViaje } from "./types-admin";

/** Contrato "modelo nuevo" (Pasos 1 a 4): ver `context/api-contracts/context.md`. */

export type EstadoOrganizacion = "TRIAL" | "ACTIVA" | "SUSPENDIDA";
export type RolOrganizacion = "RESPONSABLE" | "MIEMBRO";
export type TipoInvitacion = "MIEMBRO" | "CHOFER";

/**
 * Permisos de un miembro (contrato → "Dueño y permisos"). Lista cerrada. `GESTIONAR_VIAJES`
 * incluye siempre `VER_VIAJES` en los efectivos. El dueño tiene los cuatro siempre.
 */
export type Permiso = "VER_VIAJES" | "GESTIONAR_VIAJES" | "ANALYTICS" | "CHOFERES";
export const PERMISOS: Permiso[] = ["VER_VIAJES", "GESTIONAR_VIAJES", "ANALYTICS", "CHOFERES"];

/** Suscripción de la PyME (07-12-2026). Viene en `/me` (`organizacion`) y en `GET /:id`. */
export interface Suscripcion {
  estado: EstadoOrganizacion;
  /** `null` = no vence. */
  vence_en: string | null;
  dias_restantes: number | null;
  en_gracia: boolean;
  gracia_hasta: string | null;
  /** Mostrar el cartel de "te quedan N días". */
  aviso: boolean;
  /** `false` = SUSPENDIDA: no puede crear ni editar viajes, series ni lugares. */
  puede_operar: boolean;
  motivo_suspension: "VENCIMIENTO" | "ADMIN" | "CUENTA_ELIMINADA" | null;
  suspendida_en: string | null;
}

export interface PersonaBreve {
  id_usuario: number;
  nombre: string;
  apellido: string;
}

/** Lo que devuelve `GET /api/auth/me` para un CLIENTE (`organizacion`). */
export interface OrganizacionResumen {
  id_organizacion: number;
  nombre: string;
  estado: EstadoOrganizacion;
  /** Derivado (dueño = RESPONSABLE). No usarlo para decidir: usar `es_dueno` y `mis_permisos`. */
  rol: RolOrganizacion;
  /** Opcionales: un back anterior a "Dueño y permisos" no los manda (→ se comporta como antes). */
  es_dueno?: boolean;
  mis_permisos?: Permiso[];
  suscripcion?: Suscripcion;
}

export interface Organizacion {
  id_organizacion: number;
  nombre: string;
  /**
   * Datos fiscales: sólo vienen para el dueño y para quien tiene `GESTIONAR_VIAJES` (para el resto
   * las claves no vienen).
   */
  cuit?: string;
  razon_social?: string | null;
  direccion?: string | null;
  /** Precio v2: si los viajes llevan factura A cuando no se declara. `null` = no definido (→ `false`). */
  factura_a_por_defecto?: boolean | null;
  actualizado_en?: string;
  estado: EstadoOrganizacion;
  creado_en: string;
  mi_rol: RolOrganizacion;
  dueno?: PersonaBreve | null;
  es_dueno?: boolean;
  mis_permisos?: Permiso[];
  suscripcion?: Suscripcion;
}

export interface Miembro {
  id_usuario: number;
  nombre: string;
  apellido: string;
  /** `email` y `telefono` sólo los ve el dueño. */
  email?: string;
  telefono?: string | null;
  /** Derivado; usar `es_dueno`. */
  rol: RolOrganizacion;
  fecha_alta: string;
  es_dueno?: boolean;
  /** Lo que eligió el dueño (lo que se edita). */
  permisos?: Permiso[];
  /** Lo que vale (con `GESTIONAR_VIAJES` → también `VER_VIAJES`). */
  permisos_efectivos?: Permiso[];
}

export interface PermisosActualizados {
  mensaje: string;
  id_usuario: number;
  es_dueno: boolean;
  permisos: Permiso[];
  permisos_efectivos: Permiso[];
}

export type AccionHistorial =
  | "CREAR"
  | "INVITAR"
  | "CANJE"
  | "PERMISOS"
  | "SACAR"
  | "IRSE"
  | "TRANSFERIR"
  | "REASIGNAR_ADMIN"
  | "DUENO_PEREZOSO";

export interface EntradaHistorial {
  id_historial: number;
  accion: AccionHistorial;
  fecha: string;
  afectado: PersonaBreve | null;
  /** `null` = lo hizo el sistema. */
  actor: PersonaBreve | null;
  id_invitacion: number | null;
  antes: { es_dueno: boolean; permisos: Permiso[] } | null;
  despues: { es_dueno: boolean; permisos: Permiso[] } | null;
}

export interface HistorialPermisos {
  page: number;
  limit: number;
  total: number;
  items: EntradaHistorial[];
}

/** `codigo` sólo viene en la respuesta de creación y no se puede volver a pedir. */
export interface InvitacionCreada {
  id_invitacion: number;
  tipo: TipoInvitacion;
  codigo: string;
  /** Sólo en las de MIEMBRO. */
  permisos?: Permiso[];
  fecha_creacion: string;
  fecha_vencimiento: string;
}

export interface InvitacionPendiente {
  id_invitacion: number;
  tipo: TipoInvitacion;
  permisos?: Permiso[];
  fecha_creacion: string;
  fecha_vencimiento: string;
  creada_por: { id_usuario: number; nombre: string; apellido: string };
}

/** Vista previa de desvincular un chofer. Con `en_curso` distinto de `null`, desvincular da 409. */
export interface VistaDesvinculacion {
  viajes_a_cancelar: number[];
  en_curso: number | null;
  series_a_borrar: number[];
}

// ── Analytics (GET /api/organizaciones/:id/analytics) ───────────────────

export type Agrupar = "dia" | "semana" | "mes";

export interface Puntualidad {
  iniciados: number;
  A_TIEMPO: number;
  TARDE: number;
  MUY_TARDE: number;
  SIN_DATO: number;
}

export interface ViajeExtremo {
  monto: number;
  fecha: string;
  zona: string;
  /** Sólo con `VER_VIAJES` (o dueño): sin ese permiso las claves no vienen. */
  id_viaje?: number;
  origen?: string | null;
  destino?: string | null;
}

export interface IntervaloEvolucion {
  desde: string;
  hasta: string;
  etiqueta: string;
  solicitados: number;
  finalizados: number;
  gasto: number;
}

export interface PeriodoAnterior {
  desde: string;
  hasta: string;
  total_gastado: number;
  costo_promedio: number | null;
  solicitados: number;
  finalizados: number;
  cancelados: number;
  tasa_cancelacion: number | null;
  puntualidad: Puntualidad;
}

export interface AnalyticsPyme {
  id_organizacion: number;
  rango: {
    desde: string | null;
    hasta: string;
    todo: boolean;
    agrupar: Agrupar;
    dias: number;
    zona_horaria: string;
    criterio: string;
  };
  total_gastado: number;
  costo_promedio: number | null;
  solicitados: number;
  finalizados: number;
  cancelados: number;
  tasa_cancelacion: number | null;
  puntualidad: Puntualidad;
  por_estado: Partial<Record<EstadoViaje, number>>;
  duracion_promedio_min: number | null;
  duracion_viajes_medidos: number;
  evolucion: IntervaloEvolucion[];
  flete_mas_caro: ViajeExtremo | null;
  flete_mas_barato: ViajeExtremo | null;
  /** `null` en "Todo". */
  periodo_anterior: PeriodoAnterior | null;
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
  /** Tarea 5: salida detectada por GPS (primer ping afuera), aunque el chofer no haya tocado "Salir". */
  salida_detectada?: string | null;
  /** Tarea 5: de dónde salió `salida_real`. */
  origen_salida?: "CHOFER" | "GPS" | null;
  /** Tarea 5: el viaje se cerró solo sin que el chofer llegara a esta parada. */
  no_visitada?: boolean;
  /** Tarea 5: `false` = el viaje terminó sin salida ni peón medido; `null` = no llegó o sigue ahí. */
  peon_medido?: boolean | null;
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
  /** Precio v2: lo declarado de la parada (`null` = no declarado). */
  acceso?: AccesoParada | null;
  pisos?: number | null;
  operacion?: OperacionParada | null;
}

/** Bloque `estimado` / `real` de un viaje (Paso 3), en horas y km. */
export interface TiemposViaje {
  manejo_horas: number;
  peon_horas: number;
  total_horas: number;
  distancia_km: number | null;
  /** Tarea 5, sólo en `real`: `false` si alguna parada visitada quedó sin peón medido. */
  peon_completo?: boolean;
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
  /** Para qué es el viaje (1 a 120). `null` en viajes anteriores al 20-10-2026. */
  motivo?: string | null;
  /** Las indicaciones para el chofer (1 a 500). Obligatoria desde el 20-10-2026. */
  descripcion: string | null;
  /** El chofer no recibe precios (Precio v2): en sus rutas no viene. En v2 incluye IVA y peajes. */
  precio_estimado?: number | null;
  precio_real?: number | null;
  metodo_cobro: "CALCULO_PLATAFORMA";
  fecha_confirmacion: string | null;
  fecha_rechazo: string | null;
  fecha_inicio: string | null;
  causa_cancelacion: CausaCancelacion | null;
  motivo_cancelacion: string | null;
  puntualidad_inicio: string | null;
  paradas: ParadaPyme[];
  organizacion: { id_organizacion: number; nombre: string; cuit: string };
  /** Sólo PyME: el chofer ya no recibe datos del creador (Precio v2). */
  creador?: { id_usuario: number; nombre: string; apellido: string };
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

  // ── Tarea 5: cierre sin "Salir" ──
  cierre?: CierreViaje | null;
  cerrado_por?: CerradoPor | null;
  fecha_corte_precio?: string | null;

  // ── Precio v2 (sólo PyME y admin, salvo lo operativo) ──
  /** `2` desde el Precio v2; `null` en viajes anteriores (se siguen calculando con la v1). */
  version_precio?: 2 | null;
  precio_estimado_min?: number | null;
  precio_estimado_max?: number | null;
  precio_estimado_desglose?: DesglosePrecio | null;
  precio_medido?: number | null;
  precio_medido_desglose?: DesglosePrecio | null;
  fuente_peajes?: FuentePeajes | null;
  peajes_google_ida?: number | null;
  peajes_google_incompleto?: boolean | null;
  precio_pagado?: PrecioPagado | null;
  precio_pagado_pendiente?: boolean;
  /** Copia del vehículo al confirmar. */
  vehiculo_snapshot?: Record<string, unknown> | null;
  // Lo declarado por la PyME (operativo: también lo ve el chofer).
  tipo_servicio?: TipoServicio | null;
  ayudantes?: number | null;
  factura_a?: boolean | null;
  peajes_estimados?: number | null;
  tipo_carga?: TipoCarga | null;
  bultos?: number | null;
  peso_kg?: number | null;
  volumen_m3?: number | null;
  pallets?: number | null;
  valor_declarado?: number | null;
}

// ── Tarea 5: cierre sin "Salir" ────────────────────────────────────────

export type CerradoPor = "CHOFER" | "ORGANIZACION" | "AUTOMATICO";

/** Bloque `cierre` de las listas y el detalle (PyME y chofer). */
export interface CierreViaje {
  cerrado_por: CerradoPor | null;
  incompleto: boolean;
  /** Desde cuándo la PyME puede finalizar. `null` si el chofer no llegó a la última o no está en curso. */
  cierre_manual_desde: string | null;
  cierre_manual_habilitado: boolean;
  motivo_habilitacion: "TIEMPO" | "GPS" | null;
  hora_prevista_fin: string | null;
  /** Salida detectada de la **última** parada. */
  salida_detectada: string | null;
  cierre_automatico_en: string | null;
  fecha_corte_precio: string | null;
}

/** Respuesta de `POST /api/organizaciones/:id/viajes/:idViaje/finalizar`. */
export interface FinalizarViajeRespuesta {
  mensaje: string;
  id_viaje: number;
  estado: "FINALIZADO";
  cerrado_por: "ORGANIZACION";
  precio_real: number;
  remito_url: string | null;
  salida_real: string | null;
  origen_salida: "GPS" | null;
  peon_medido: boolean;
  fecha_corte_precio: string;
  estimado?: TiemposViaje | null;
  real?: TiemposViaje | null;
}

// ── Precio v2 ──────────────────────────────────────────────────────────

export type TipoServicio = "LIVIANO" | "EQUIPO" | "CAMION";
export type TipoCarga = "GENERAL" | "REFRIGERADA" | "PELIGROSA" | "FRAGIL";
export type AccesoParada = "PLANTA_BAJA" | "ESCALERA" | "ASCENSOR";
export type OperacionParada = "CARGA" | "DESCARGA" | "CARGA_Y_DESCARGA";
export type FuentePeajes = "PYME" | "GOOGLE" | "NINGUNA";

/**
 * Datos que declara la PyME al crear o editar un viaje, una serie o al cotizar. Todos opcionales: si
 * no vienen, el backend guarda `null` y calcula con el default. En **editar**, `null` borra lo declarado.
 */
export interface DatosDeclarados {
  tipo_servicio?: TipoServicio | null;
  /** LIVIANO y CAMION: 0 a 1. EQUIPO: siempre 2. */
  ayudantes?: number | null;
  factura_a?: boolean | null;
  /** Total de peajes del viaje (ida y vuelta), pesos enteros. Gana sobre Google. */
  peajes_estimados?: number | null;
  tipo_carga?: TipoCarga | null;
  bultos?: number | null;
  peso_kg?: number | null;
  volumen_m3?: number | null;
  pallets?: number | null;
  valor_declarado?: number | null;
}

/** Lo declarado de una parada. `pisos` es obligatorio con ESCALERA o ASCENSOR. */
export interface DatosParadaDeclarados {
  acceso?: AccesoParada | null;
  pisos?: number | null;
  operacion?: OperacionParada | null;
}

export interface PeajesDetalle {
  google_ida: number | null;
  factor_vuelta: number;
  multiplicador: number;
  google_total: number | null;
  pyme: number | null;
  usados: number;
  fuente: FuentePeajes;
  incompleto: boolean | null;
  error: boolean;
}

/**
 * Desglose del precio v2 (`version: 2`). El backend lo calcula; la web sólo lo muestra. Recortado a
 * lo que se usa: trae también `parametros` y `entradas`.
 */
export interface DesglosePrecioV2 {
  version: 2;
  servicio: TipoServicio;
  horas: number;
  horas_facturables: number;
  tiempo_base: number;
  ayudantes: number;
  costo_ayudantes: number;
  tiempo: number;
  km_ida: number;
  distancia: number;
  regimen: "TIEMPO" | "DISTANCIA";
  precio_base: number;
  recargo_provincia: number;
  recargo_escalera: number;
  paradas_extra: number;
  monto_paradas_extra: number;
  subtotal_sin_iva: number;
  factura_a: boolean;
  iva: number;
  peajes: number;
  fuente_peajes: FuentePeajes;
  peajes_detalle?: PeajesDetalle;
  ajuste_redondeo: number;
  total: number;
  bajo: number;
  alto: number;
  entradas?: { fuente_km?: "GPS" | "ESTIMADA" | "ESTIMADA_PARCIAL"; [k: string]: unknown };
}

/** v1 (viajes viejos y marketplace): la forma de siempre. */
export interface DesglosePrecioV1 {
  version?: undefined;
  precio_por_tiempo: number | null;
  precio_por_distancia: number | null;
  tiempo_horas: number;
  distancia_km: number;
  tiempo_capital?: number | null;
  distancia_provincia?: number | null;
  fraccion_caba?: number;
  tarifa_hora: number | null;
  tarifa_km: number | null;
  es_hora_pico?: boolean;
}

export type DesglosePrecio = DesglosePrecioV1 | DesglosePrecioV2;

export const esDesgloseV2 = (d: DesglosePrecio | null | undefined): d is DesglosePrecioV2 =>
  !!d && (d as DesglosePrecioV2).version === 2;

/** Respuesta de `POST /api/organizaciones/:id/viajes/estimar-precio`. No crea nada. */
export interface EstimacionPrecio {
  /** 2 o 3 (desde el 21-11-2026 los nuevos salen con 3). La web no calcula: sólo muestra. */
  version_precio: 2 | 3;
  zona: string;
  total: number;
  bajo: number;
  alto: number;
  desglose: DesglosePrecioV2;
  peajes: {
    pyme: number | null;
    google: number | null;
    google_ida: number | null;
    usados: number;
    fuente: FuentePeajes;
    incompleto: boolean | null;
    error: boolean;
  };
  estimado?: TiemposViaje & { horas_precio?: number; inicio_estimado?: string; fin_estimado?: string };
}

/** Body de `estimar-precio`: el de crear, sin chofer, motivo ni descripción; fecha opcional. */
export type EstimarPrecioBody = DatosDeclarados & { paradas: ParadaNueva[]; fecha_programada?: string };

// ── Feedback del precio pagado ─────────────────────────────────────────

export type MetodoPago = "EFECTIVO" | "TRANSFERENCIA" | "OTRO";

export interface PrecioPagado {
  monto: number;
  incluye_iva: boolean;
  monto_peajes: number | null;
  metodo_pago: MetodoPago | null;
  ayudantes_reales: number | null;
  comentario: string | null;
  id_usuario?: number;
  creado_en?: string;
  actualizado_en?: string;
  ediciones?: number;
}

/** Body de `PUT .../precio-pagado`. PUT reemplaza: lo opcional que no llega queda `null`. */
export interface PrecioPagadoBody {
  monto: number;
  incluye_iva: boolean;
  monto_peajes?: number;
  metodo_pago?: MetodoPago;
  ayudantes_reales?: number;
  comentario?: string;
}

export interface PrecioPagadoRespuesta {
  id_viaje: number;
  precio_pagado: PrecioPagado | null;
  precio_pagado_pendiente: boolean;
  editable: boolean;
  editable_hasta: string | null;
  creado?: boolean;
}

export interface PrecioPagadoPendiente {
  id_viaje: number;
  fecha_programada: string;
  fecha_fin: string;
  editable_hasta: string;
  motivo: string | null;
  origen: string | null;
  destino: string | null;
  cantidad_paradas: number;
  version_precio: 2 | null;
  precio_estimado: number | null;
  rango: { bajo: number; alto: number } | null;
  precio_real: number | null;
}

export interface PrecioPagadoPendientes {
  total: number;
  page: number;
  limit: number;
  viajes: PrecioPagadoPendiente[];
}

export type GrupoViajePyme = "activos" | "en_curso" | "historial";
export type GrupoViajeChofer = "asignados" | "confirmados" | "en_curso" | "historial";

export interface ParadaCoords {
  lat: number;
  lng: number;
  direccion?: string;
}

/**
 * Una parada se manda con coordenadas o con un lugar guardado (Paso 4), nunca las dos cosas. Con
 * `id_lugar` y sin `acceso`, el backend copia el acceso y los pisos del lugar.
 */
export type ParadaNueva = (ParadaCoords | { id_lugar: number }) & DatosParadaDeclarados;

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
  /** Precio v2: se copian a la parada cuando se usa el lugar sin declarar `acceso`. */
  acceso_por_defecto?: AccesoParada | null;
  pisos_por_defecto?: number | null;
  activo: boolean;
  creado_en: string;
  actualizado_en: string;
}

export interface LugarNuevo {
  nombre: string;
  direccion: string;
  lat: number;
  lng: number;
  acceso_por_defecto?: AccesoParada | null;
  pisos_por_defecto?: number | null;
}

// ── Series de viajes (Paso 4) ──────────────────────────────────────────

export type FrecuenciaSerie = "DIARIA" | "DIAS_SEMANA" | "SEMANAL" | "MENSUAL";
export type EstadoSerie = "ACTIVA" | "CANCELADA" | "BORRADA";

export interface ParadaSerie extends DatosParadaDeclarados {
  orden: number;
  lat: number;
  lng: number;
  direccion: string | null;
  id_lugar: number | null;
  lugar: LugarDeParada | null;
}

export interface Serie extends DatosDeclarados {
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
  motivo?: string | null;
  descripcion?: string | null;
  estado: EstadoSerie;
  fecha_baja?: string | null;
  creado_en?: string;
  actualizado_en?: string;
  /** Sólo en la lista. */
  resumen_viajes?: { total: number; por_estado: Partial<Record<EstadoViaje, number>> };
}

export interface SerieNueva extends DatosDeclarados {
  id_conductor: number;
  frecuencia: FrecuenciaSerie;
  dias_semana?: number[];
  dia_semana?: number;
  dia_mes?: number;
  hora: string;
  fecha_desde: string;
  fecha_hasta?: string;
  paradas: ParadaNueva[];
  /** Obligatorio (1 a 120). Se copia a cada viaje de la serie. */
  motivo: string;
  /** Obligatoria (1 a 500). */
  descripcion: string;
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

/**
 * Body de `POST /api/organizaciones/:id/viajes`. `zona` no se manda: la calcula el servidor.
 * `condiciones_requeridas` ya no existe (20-10): si llega, el backend la ignora.
 */
export interface NuevoViajePyme extends DatosDeclarados {
  id_conductor: number;
  fecha_programada: string;
  paradas: ParadaNueva[];
  /** Obligatorio (1 a 120). */
  motivo: string;
  /** Obligatoria (1 a 500). */
  descripcion: string;
}

/**
 * Body de `PUT /api/organizaciones/:id/viajes/:idViaje`: sólo lo que cambia. El viaje tiene que
 * **quedar** con `motivo` y `descripcion`: un viaje viejo sin motivo no se edita sin mandarlo.
 */
export interface EdicionViajePyme extends DatosDeclarados {
  fecha_programada?: string;
  paradas?: ParadaNueva[];
  motivo?: string;
  descripcion?: string;
}

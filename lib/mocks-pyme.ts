import type {
  Chofer,
  DatosDeclarados,
  DesglosePrecioV2,
  EdicionViajePyme,
  EstimarPrecioBody,
  NuevoViajePyme,
  PrecioPagado,
  PrecioPagadoBody,
  InvitacionPendiente,
  Lugar,
  LugarNuevo,
  Miembro,
  Organizacion,
  ParadaNueva,
  ParadaPyme,
  Serie,
  SerieNueva,
  ViajePyme,
  AnalyticsPyme,
  EntradaHistorial,
  Permiso,
} from "./types-pyme";
import { MAX_PARADAS, PERMISOS } from "./types-pyme";
import { MOCK_ES_DUENO, MOCK_PERMISOS, MOCK_SUSPENDIDA, suscripcionMock } from "./mocks-permisos";

/** Fixtures MOCK del modelo nuevo. Sesión 1: sólo identidad; los viajes llegan en la sesión 3. */

const ORG: Organizacion = {
  id_organizacion: 1,
  nombre: "PyME Demo S.A.",
  cuit: "30712345671",
  razon_social: "PyME Demo Sociedad Anónima",
  direccion: "Av. Siempreviva 742",
  estado: "TRIAL",
  creado_en: "2026-10-01T12:00:00.000Z",
  actualizado_en: "2026-10-01T12:00:00.000Z",
  factura_a_por_defecto: true,
  mi_rol: "RESPONSABLE",
};

/** Efectivos, como el backend: `GESTIONAR_VIAJES` trae `VER_VIAJES`. */
const efectivos = (ps: Permiso[]): Permiso[] =>
  PERMISOS.filter((p) => ps.includes(p) || (p === "VER_VIAJES" && ps.includes("GESTIONAR_VIAJES")));

const miembro = (id_usuario: number, nombre: string, apellido: string, email: string, es_dueno: boolean, permisos: Permiso[], fecha_alta: string): Miembro => ({
  id_usuario, nombre, apellido, email, telefono: null, es_dueno, rol: es_dueno ? "RESPONSABLE" : "MIEMBRO", fecha_alta,
  permisos: es_dueno ? [...PERMISOS] : permisos, permisos_efectivos: es_dueno ? [...PERMISOS] : efectivos(permisos),
});

/** El usuario MOCK es el id 1. Si no es el dueño (`NEXT_PUBLIC_MOCK_PERMISOS`), la dueña es Laura (id 9). */
const MIEMBROS: Miembro[] = [
  miembro(9, "Laura", "Pérez", "laura@demo.com", !MOCK_ES_DUENO, ["VER_VIAJES", "ANALYTICS"], "2026-09-28T12:00:00.000Z"),
  miembro(1, "Joaquín", "Test", "joaco@fleter.com", MOCK_ES_DUENO, MOCK_PERMISOS, "2026-10-01T12:00:00.000Z"),
  miembro(10, "Martín", "Ruiz", "martin@demo.com", false, ["GESTIONAR_VIAJES"], "2026-10-02T12:00:00.000Z"),
  miembro(11, "Sofía", "Benítez", "sofia@demo.com", false, ["ANALYTICS"], "2026-11-12T12:00:00.000Z"),
];

const yo = () => MIEMBROS.find((m) => m.id_usuario === 1)!;
const soyDueno = () => !!yo().es_dueno;
const tengo = (p: Permiso) => soyDueno() || (yo().permisos_efectivos ?? []).includes(p);

const MENSAJE_PERMISO: Record<Permiso | "DUENO", string> = {
  DUENO: "Solo el dueño de la PyME puede hacer esto",
  VER_VIAJES: "No tenés permiso para ver los viajes de esta PyME",
  GESTIONAR_VIAJES: "No tenés permiso para gestionar los viajes de esta PyME",
  ANALYTICS: "No tenés permiso para ver los analytics de esta PyME",
  CHOFERES: "No tenés permiso para gestionar los choferes de esta PyME",
};
/** 403 como el backend si al usuario MOCK le falta el permiso (o ser el dueño). */
function exigir(...alguno: (Permiso | "DUENO")[]) {
  if (alguno.some((p) => (p === "DUENO" ? soyDueno() : tengo(p)))) return;
  throw err(MENSAJE_PERMISO[alguno[0]], 403);
}
function noSuspendida() {
  if (MOCK_SUSPENDIDA) {
    throw err("La PyME esta suspendida: no puede crear ni modificar viajes", 403, {
      codigo: "PYME_SUSPENDIDA", motivo: "VENCIMIENTO", suscripcion: suscripcionMock(),
    });
  }
}

/** `GET /:id` como lo ve el usuario MOCK: sin datos fiscales si no es dueño ni gestiona viajes. */
function orgVista(): Organizacion {
  const dueno = MIEMBROS.find((m) => m.es_dueno)!;
  const vista: Organizacion = {
    ...ORG,
    mi_rol: soyDueno() ? "RESPONSABLE" : "MIEMBRO",
    dueno: { id_usuario: dueno.id_usuario, nombre: dueno.nombre, apellido: dueno.apellido },
    es_dueno: soyDueno(),
    mis_permisos: soyDueno() ? [...PERMISOS] : yo().permisos_efectivos,
    suscripcion: suscripcionMock(),
  };
  if (!soyDueno() && !tengo("GESTIONAR_VIAJES")) {
    delete vista.cuit;
    delete vista.razon_social;
    delete vista.direccion;
    delete vista.factura_a_por_defecto;
    delete vista.actualizado_en;
  }
  return vista;
}

const HISTORIAL: EntradaHistorial[] = [
  { id_historial: 1, accion: "CREAR", fecha: "2026-09-28T12:00:00.000Z", afectado: { id_usuario: 9, nombre: "Laura", apellido: "Pérez" }, actor: { id_usuario: 9, nombre: "Laura", apellido: "Pérez" }, id_invitacion: null, antes: null, despues: { es_dueno: true, permisos: [...PERMISOS] } },
  { id_historial: 2, accion: "CANJE", fecha: "2026-10-01T12:00:00.000Z", afectado: { id_usuario: 1, nombre: "Joaquín", apellido: "Test" }, actor: { id_usuario: 1, nombre: "Joaquín", apellido: "Test" }, id_invitacion: 3, antes: null, despues: { es_dueno: false, permisos: ["VER_VIAJES", "ANALYTICS"] } },
  { id_historial: 3, accion: "CANJE", fecha: "2026-10-02T12:00:00.000Z", afectado: { id_usuario: 10, nombre: "Martín", apellido: "Ruiz" }, actor: { id_usuario: 10, nombre: "Martín", apellido: "Ruiz" }, id_invitacion: 4, antes: null, despues: { es_dueno: false, permisos: ["VER_VIAJES", "ANALYTICS"] } },
  { id_historial: 4, accion: "PERMISOS", fecha: "2026-10-03T15:30:00.000Z", afectado: { id_usuario: 10, nombre: "Martín", apellido: "Ruiz" }, actor: { id_usuario: 9, nombre: "Laura", apellido: "Pérez" }, id_invitacion: null, antes: { es_dueno: false, permisos: ["VER_VIAJES", "ANALYTICS"] }, despues: { es_dueno: false, permisos: ["VER_VIAJES", "GESTIONAR_VIAJES"] } },
  { id_historial: 5, accion: "TRANSFERIR", fecha: "2026-10-04T10:00:00.000Z", afectado: { id_usuario: 1, nombre: "Joaquín", apellido: "Test" }, actor: { id_usuario: 9, nombre: "Laura", apellido: "Pérez" }, id_invitacion: null, antes: { es_dueno: false, permisos: ["VER_VIAJES", "ANALYTICS"] }, despues: { es_dueno: true, permisos: [...PERMISOS] } },
  { id_historial: 6, accion: "CANJE", fecha: "2026-11-12T12:00:00.000Z", afectado: { id_usuario: 11, nombre: "Sofía", apellido: "Benítez" }, actor: { id_usuario: 11, nombre: "Sofía", apellido: "Benítez" }, id_invitacion: 5, antes: null, despues: { es_dueno: false, permisos: ["ANALYTICS"] } },
].reverse() as EntradaHistorial[];

function registrarHistorial(accion: EntradaHistorial["accion"], afectado: Miembro | null, antes: EntradaHistorial["antes"], despues: EntradaHistorial["despues"]) {
  HISTORIAL.unshift({
    id_historial: Date.now(), accion, fecha: new Date().toISOString(),
    afectado: afectado ? { id_usuario: afectado.id_usuario, nombre: afectado.nombre, apellido: afectado.apellido } : null,
    actor: { id_usuario: 1, nombre: "Joaquín", apellido: "Test" }, id_invitacion: null, antes, despues,
  });
}

const chofer = (id_conductor: number, nombre: string, apellido: string, telefono: string, fecha_alta: string, vehiculos: Chofer["vehiculos"]): Chofer => ({
  id_conductor, id_usuario: id_conductor + 8, nombre, apellido, telefono, fecha_alta, metodo_cobro: "CALCULO_PLATAFORMA", vehiculos,
});

const CHOFERES: Chofer[] = [
  chofer(4, "Carlos", "Gómez", "+5491189350006", "2026-10-03T12:00:00.000Z", [
    { id_vehiculo: 1, patente: "AB123CD", marca: "Ford", modelo: "Transit", anio: 2022, color: "Blanco", tipo_vehiculo: "furgon", condiciones: ["FRAGIL"] },
  ]),
  chofer(5, "Marcos", "Díaz", "+5491155501234", "2026-10-06T12:00:00.000Z", [
    { id_vehiculo: 2, patente: "AE456FG", marca: "Renault", modelo: "Kangoo", anio: 2021, color: "Gris", tipo_vehiculo: "utilitario", condiciones: [] },
    { id_vehiculo: 3, patente: "AD789HJ", marca: "Mercedes-Benz", modelo: "Sprinter", anio: 2019, color: "Blanco", tipo_vehiculo: "furgon", condiciones: [] },
  ]),
  chofer(6, "Gisela", "Fernández", "+5491167702345", "2026-10-20T12:00:00.000Z", [
    { id_vehiculo: 4, patente: "AF012KL", marca: "Iveco", modelo: "Daily 70C", anio: 2020, color: "Azul", tipo_vehiculo: "camion", condiciones: ["CARGA_PESADA"] },
  ]),
  chofer(7, "Juan Ignacio", "Montenegro Altamirano", "+5491143303456", "2026-11-02T12:00:00.000Z", [
    { id_vehiculo: 5, patente: "AC345MN", marca: "Toyota", modelo: "Hilux", anio: 2023, color: "Negro", tipo_vehiculo: "pickup", condiciones: [] },
  ]),
  // Sin vehículos propios: no se le puede asignar (el backend da 400).
  chofer(8, "Rubén", "Sosa", "+5491122204567", "2026-12-01T12:00:00.000Z", []),
];

const INVITACIONES: InvitacionPendiente[] = [];

const lugar = (id_lugar: number, nombre: string, direccion: string, lat: number, lng: number, extra: Partial<Lugar> = {}): Lugar => ({
  id_lugar, id_organizacion: 1, nombre, direccion, lat, lng, activo: true, creado_en: "2026-10-05T12:00:00.000Z", actualizado_en: "2026-10-05T12:00:00.000Z", ...extra,
});

const LUGARES: Lugar[] = [
  lugar(40, "Depósito Corrientes", "Av. Corrientes 1234, CABA", -34.6037, -58.3816),
  lugar(41, "Sucursal Palermo", "Av. Santa Fe 3200, CABA", -34.5875, -58.4105),
  lugar(42, "Taller Warnes", "Av. Warnes 1840, CABA", -34.5954, -58.4497),
  lugar(43, "Showroom Barracas", "Av. Montes de Oca 900, CABA", -34.6378, -58.3772, { acceso_por_defecto: "ESCALERA", pisos_por_defecto: 1 }),
  lugar(44, "Depósito Dock Sud", "Av. Debenedetti 1500, Dock Sud", -34.6516, -58.3449),
  lugar(45, "Cliente La Tablada", "Av. Crovara 4250, La Tablada", -34.6884, -58.5263),
];

const SERIES: Serie[] = [];

const PRECIOS_PAGADOS = new Map<number, PrecioPagado>();

/**
 * Desglose v2 **de mentira**, sólo para MOCK: números fijos por servicio con la forma del contrato.
 * No replica la fórmula del backend (la web no calcula precios).
 */
function desgloseMock(d: DatosDeclarados, nParadas: number, escalera = false): DesglosePrecioV2 {
  const servicio = d.tipo_servicio ?? "LIVIANO";
  const ayudantes = servicio === "EQUIPO" ? 2 : d.ayudantes ?? 0;
  const tiempo_base = servicio === "CAMION" ? 160000 : servicio === "EQUIPO" ? 120000 : 84000;
  const costo_ayudantes = ayudantes * 24000;
  const tiempo = tiempo_base + costo_ayudantes;
  const recargo_escalera = escalera ? Math.round(tiempo * 0.25) : 0;
  const paradas_extra = Math.max(0, nParadas - 2);
  const monto_paradas_extra = paradas_extra * 25000;
  const subtotal = tiempo + recargo_escalera + monto_paradas_extra;
  const iva = d.factura_a ? Math.round(subtotal * 0.21) : 0;
  const peajes = d.peajes_estimados ?? 0;
  const crudo = subtotal + iva + peajes;
  const total = Math.round(crudo / 1000) * 1000;
  return {
    version: 2, servicio, horas: 0.7, horas_facturables: 2, tiempo_base, ayudantes, costo_ayudantes, tiempo,
    km_ida: 4.32, distancia: 19440, regimen: "TIEMPO", precio_base: tiempo, recargo_provincia: 0, recargo_escalera,
    paradas_extra, monto_paradas_extra, subtotal_sin_iva: subtotal, factura_a: !!d.factura_a, iva, peajes,
    fuente_peajes: d.peajes_estimados != null ? "PYME" : "NINGUNA", ajuste_redondeo: total - crudo, total,
    bajo: Math.round((total * 0.8) / 1000) * 1000, alto: Math.round((total * 1.3) / 1000) * 1000,
  };
}

const DECLARADOS: (keyof DatosDeclarados)[] = [
  "tipo_servicio", "ayudantes", "factura_a", "peajes_estimados", "tipo_carga", "bultos", "peso_kg", "volumen_m3", "pallets", "valor_declarado",
];
const declarados = (b: DatosDeclarados): DatosDeclarados =>
  Object.fromEntries(DECLARADOS.filter((k) => b[k] !== undefined).map((k) => [k, b[k]]));

/** Como el backend: motivo y descripción obligatorios, 1 a 120 y 1 a 500. */
function validarTextos(b: { motivo?: unknown; descripcion?: unknown }, parcial = false) {
  for (const [campo, max, art] of [["motivo", 120, "o"], ["descripcion", 500, "a"]] as const) {
    const v = b[campo];
    if (v === undefined && parcial) continue;
    if (v === undefined) throw err(`${campo} es requerid${art}`, 400);
    if (typeof v !== "string") throw err(`${campo} debe ser texto`, 400);
    if (!v.trim()) throw err(`${campo} no puede estar vaci${art}`, 400);
    if (v.trim().length > max) throw err(`${campo} puede tener como máximo ${max} caracteres`, 400);
  }
}

/** Precio v2 de un viaje (mock): copia el desglose a las columnas. */
function conPrecioV2(v: ViajePyme): ViajePyme {
  const d = desgloseMock(v, v.paradas.length, v.paradas.some((p) => p.acceso === "ESCALERA"));
  v.version_precio = 2;
  v.precio_estimado = d.total;
  v.precio_estimado_min = d.bajo;
  v.precio_estimado_max = d.alto;
  v.precio_estimado_desglose = d;
  v.fuente_peajes = d.fuente_peajes;
  return v;
}

const hace = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

const PEON_MIN = 30;
const MANEJO_TRAMO_MIN = 15;
const plus = (iso: string, min: number) => new Date(new Date(iso).getTime() + min * 60_000).toISOString();

/**
 * Tiempos por parada como los arma el backend (Paso 3): 30 min de peón en cada parada y un tramo de
 * manejo fijo entre paradas. Si `finalizado`, inventa reales con algo de demora. Sólo para MOCK.
 */
function conTiempos(inicio: string, paradas: ParadaPyme[], finalizado = false): ParadaPyme[] {
  let llegada = inicio;
  let llegadaReal = plus(inicio, 5);
  return paradas.map((p, i) => {
    if (i > 0) {
      llegada = plus(llegada, PEON_MIN + MANEJO_TRAMO_MIN);
      llegadaReal = plus(llegadaReal, PEON_MIN + 4 + MANEJO_TRAMO_MIN + 3);
    }
    const real = finalizado
      ? {
          estado: "ENTREGADO" as const,
          fecha_entrega: llegadaReal,
          llegada_real: llegadaReal,
          salida_real: plus(llegadaReal, PEON_MIN + 4),
          peon_real_min: PEON_MIN + 4,
          manejo_real_min: i === 0 ? null : MANEJO_TRAMO_MIN + 3,
          diferencia_min: Math.round((new Date(llegadaReal).getTime() - new Date(llegada).getTime()) / 60_000),
        }
      : { llegada_real: null, salida_real: null, peon_real_min: null, manejo_real_min: null, diferencia_min: null };
    return {
      ...p,
      llegada_estimada: llegada,
      salida_estimada: plus(llegada, PEON_MIN),
      peon_estimado_min: PEON_MIN,
      manejo_estimado_min: i === 0 ? null : MANEJO_TRAMO_MIN,
      distancia_estimada_km: i === 0 ? null : 4.3,
      ...real,
    };
  });
}

function tiemposViaje(paradas: ParadaPyme[]) {
  const n = paradas.length;
  const manejo = ((n - 1) * MANEJO_TRAMO_MIN) / 60;
  const peon = (n * PEON_MIN) / 60;
  return { manejo_horas: manejo, peon_horas: peon, total_horas: manejo + peon, distancia_km: (n - 1) * 4.3 };
}

function viajeBase(id: number, estado: ViajePyme["estado"], horas: number, extra: Partial<ViajePyme> = {}): ViajePyme {
  const chofer = CHOFERES[0];
  const conChofer = estado !== "RECHAZADO";
  const fechaProg = hace(-horas);
  return {
    id_viaje: id,
    id_organizacion: 1,
    id_conductor: chofer.id_conductor,
    id_vehiculo: ["CONFIRMADO", "CARGANDO", "EN_RUTA", "DESCARGANDO", "FINALIZADO"].includes(estado) ? chofer.vehiculos[0].id_vehiculo : null,
    estado,
    zona: "CABA",
    fecha_programada: fechaProg,
    motivo: "Reposición de stock en sucursal Palermo",
    descripcion: "Portón azul, tocar timbre. Preguntar por Laura.",
    precio_estimado: 84000,
    precio_real: estado === "FINALIZADO" ? 108000 : null,
    metodo_cobro: "CALCULO_PLATAFORMA",
    fecha_confirmacion: null,
    fecha_rechazo: estado === "RECHAZADO" ? hace(2) : null,
    fecha_inicio: null,
    causa_cancelacion: estado === "CANCELADO" ? "ORGANIZACION" : null,
    motivo_cancelacion: null,
    puntualidad_inicio: null,
    paradas: conTiempos(fechaProg, [
      { id_parada: id * 10 + 1, id_viaje: id, orden: 1, direccion: "Av. Corrientes 1234, CABA", latitud: -34.6037, longitud: -58.3816, estado: "PENDIENTE", fecha_entrega: null, id_lugar: 40, lugar: { id_lugar: 40, nombre: "Depósito Corrientes", activo: true } },
      { id_parada: id * 10 + 2, id_viaje: id, orden: 2, direccion: "Av. Warnes 1840, CABA", latitud: -34.5895, longitud: -58.3974, estado: "PENDIENTE", fecha_entrega: null, id_lugar: null, lugar: null },
    ], estado === "FINALIZADO"),
    organizacion: { id_organizacion: 1, nombre: ORG.nombre, cuit: ORG.cuit ?? "" },
    creador: { id_usuario: 1, nombre: "Joaquín", apellido: "Test" },
    conductor: conChofer
      ? { id_conductor: chofer.id_conductor, id_usuario: chofer.id_usuario, nombre: chofer.nombre, apellido: chofer.apellido, telefono: chofer.telefono }
      : null,
    vehiculo: null,
    historial_estados: [{ id_historial: id * 100, id_viaje: id, estado: "ASIGNADO", fecha: hace(24), id_usuario: 1, origen: "CLIENTE" }],
    tipo_servicio: "LIVIANO",
    ayudantes: 0,
    factura_a: false,
    cerrado_por: estado === "FINALIZADO" ? "CHOFER" : null,
    precio_pagado: null,
    precio_pagado_pendiente: estado === "FINALIZADO",
    duracion_estimada: 75,
    duracion_real: estado === "FINALIZADO" ? 86 : null,
    estimado: { manejo_horas: 0.25, peon_horas: 1, total_horas: 1.25, distancia_km: 4.3 },
    real: estado === "FINALIZADO" ? { manejo_horas: 0.3, peon_horas: 1.133, total_horas: 1.433, distancia_km: 4.6 } : null,
    id_serie: null,
    vencido: estado === "VENCIDO",
    remito_url: estado === "FINALIZADO" ? "https://example.com/remito.pdf" : null,
    ruta_planeada: null,
    ...extra,
  };
}

const VIAJES: ViajePyme[] = [
  viajeBase(501, "ASIGNADO", 30),
  viajeBase(502, "CONFIRMADO", 52),
  viajeBase(503, "EN_RUTA", -1, { fecha_inicio: hace(1) }),
  viajeBase(504, "FINALIZADO", -72),
  viajeBase(505, "RECHAZADO", -10),
  viajeBase(506, "CANCELADO", -20, { motivo_cancelacion: "Se suspendió el pedido" }),
  viajeBase(507, "VENCIDO", -40),
];
for (const v of VIAJES) {
  conPrecioV2(v);
  if (v.estado === "FINALIZADO") v.precio_medido_desglose = { ...(v.precio_estimado_desglose as DesglosePrecioV2), total: v.precio_real!, entradas: { fuente_km: "GPS" } };
  if (v.vehiculo === null && v.id_vehiculo) {
    const veh = CHOFERES[0].vehiculos[0];
    v.vehiculo = { id_vehiculo: veh.id_vehiculo, patente: veh.patente, marca: veh.marca, modelo: veh.modelo, anio: veh.anio, color: veh.color, tipo_vehiculo: veh.tipo_vehiculo };
  }
  if (v.estado !== "ASIGNADO") {
    v.historial_estados.push({ id_historial: v.id_viaje * 100 + 1, id_viaje: v.id_viaje, estado: v.estado, fecha: hace(2), id_usuario: null, origen: "SISTEMA" });
  }
}

{
  const v = VIAJES.find((x) => x.id_viaje === 503)!;
  v.estado = "DESCARGANDO";
  const [p1, p2] = v.paradas;
  Object.assign(p1, { estado: "ENTREGADO", llegada_real: hace(1), salida_real: hace(0.6), origen_salida: "CHOFER", peon_medido: true });
  Object.assign(p2, { llegada_real: hace(0.3), salida_detectada: hace(0.05), acceso: "ESCALERA", pisos: 2, operacion: "DESCARGA" });
  v.ayudantes = 1;
  conPrecioV2(v);
  v.cierre = {
    cerrado_por: null, incompleto: false, cierre_manual_desde: hace(0.05), cierre_manual_habilitado: true,
    motivo_habilitacion: "GPS", hora_prevista_fin: plus(hace(0.3), PEON_MIN), salida_detectada: hace(0.05),
    cierre_automatico_en: new Date(new Date().setHours(23, 59, 59, 0)).toISOString(), fecha_corte_precio: null,
  };
}

const GRUPOS: Record<string, ViajePyme["estado"][]> = {
  activos: ["ASIGNADO", "CONFIRMADO", "CARGANDO", "EN_RUTA", "DESCARGANDO"],
  en_curso: ["CARGANDO", "EN_RUTA", "DESCARGANDO"],
  historial: ["FINALIZADO", "CANCELADO", "RECHAZADO", "VENCIDO"],
};

const err = (m: string, status: number, body: Record<string, unknown> = {}) => Object.assign(new Error(m), { status, body });

/** Resuelve `{ id_lugar }` copiando dirección y coordenadas (snapshot), como el backend. */
function paradasDelBody(idViaje: number, inicio: string, paradas: ParadaNueva[]): ParadaPyme[] {
  if (paradas.length > MAX_PARADAS) throw err(`Un viaje puede tener como máximo ${MAX_PARADAS} paradas`, 400);
  return conTiempos(
    inicio,
    paradas.map((x, i) => {
      const base = { id_parada: idViaje * 10 + i + 1, id_viaje: idViaje, orden: i + 1, estado: "PENDIENTE" as const, fecha_entrega: null };
      if ("id_lugar" in x) {
        const l = LUGARES.find((y) => y.id_lugar === x.id_lugar && y.activo);
        if (!l) throw err(`El lugar ${x.id_lugar} no existe o no esta activo`, 400);
        return { ...base, direccion: l.direccion, latitud: l.lat, longitud: l.lng, id_lugar: l.id_lugar, lugar: { id_lugar: l.id_lugar, nombre: l.nombre, activo: true } };
      }
      return { ...base, direccion: x.direccion ?? null, latitud: x.lat, longitud: x.lng, id_lugar: null, lugar: null };
    })
  );
}

const fechaAR = (d: Date) => new Date(d.getTime() - 3 * 3600_000).toISOString().slice(0, 10);

/** Fechas (YYYY-MM-DD, Argentina) que genera una serie. Simplificado: sin salteadas por anticipación. */
function fechasDeSerie(b: SerieNueva): { fechas: string[]; ajustadas: { fecha: string; motivo: "FIN_DE_MES" }[] } {
  const desde = new Date(`${b.fecha_desde}T12:00:00Z`);
  const hasta = new Date(`${b.fecha_hasta ?? fechaAR(new Date(desde.getTime() + 30 * 86400_000))}T12:00:00Z`);
  const fechas: string[] = [];
  const ajustadas: { fecha: string; motivo: "FIN_DE_MES" }[] = [];
  for (let d = new Date(desde); d <= hasta; d = new Date(d.getTime() + 86400_000)) {
    const dow = ((d.getUTCDay() + 6) % 7) + 1; // 1 = lunes
    const iso = d.toISOString().slice(0, 10);
    if (b.frecuencia === "DIARIA") fechas.push(iso);
    else if (b.frecuencia === "DIAS_SEMANA" && b.dias_semana?.includes(dow)) fechas.push(iso);
    else if (b.frecuencia === "SEMANAL" && b.dia_semana === dow) fechas.push(iso);
    else if (b.frecuencia === "MENSUAL" && b.dia_mes) {
      const ultimo = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
      const dia = Math.min(b.dia_mes, ultimo);
      if (d.getUTCDate() === dia) {
        fechas.push(iso);
        if (dia !== b.dia_mes) ajustadas.push({ fecha: iso, motivo: "FIN_DE_MES" });
      }
    }
  }
  return { fechas, ajustadas };
}

function resumenSerie(s: Serie) {
  const vs = VIAJES.filter((v) => v.id_serie === s.id_serie);
  const por_estado: Record<string, number> = {};
  for (const v of vs) por_estado[v.estado] = (por_estado[v.estado] ?? 0) + 1;
  return { ...s, resumen_viajes: { total: vs.length, por_estado } };
}

/** Devuelve `undefined` si la ruta no es del modelo nuevo (el caller sigue con los otros mocks). */
export function pymeMock(path: string, method: string, body?: unknown): unknown {
  const p = path.split("?")[0];

  if (p === "/api/organizaciones" && method === "POST") {
    const b = body as { nombre: string; cuit: string };
    return { ...ORG, nombre: b.nombre, cuit: b.cuit.replace(/\D/g, "") };
  }
  if (p === "/api/invitaciones/canjear" && method === "POST") {
    const raw = ((body as { codigo?: string })?.codigo ?? "").replace(/[\s-]/g, "").toUpperCase();
    if (raw.length !== 10) throw Object.assign(new Error("Codigo invalido"), { status: 400 });
    if (process.env.NEXT_PUBLIC_MOCK_ROLE === "CONDUCTOR") {
      return { mensaje: "Te vinculaste a la PyME", tipo: "CHOFER", organizacion: { id_organizacion: 1, nombre: ORG.nombre } };
    }
    return {
      mensaje: "Te uniste a la PyME",
      tipo: "MIEMBRO",
      organizacion: { id_organizacion: 1, nombre: ORG.nombre, estado: ORG.estado, rol: "MIEMBRO", es_dueno: false, mis_permisos: ["VER_VIAJES", "ANALYTICS"] },
    };
  }
  if (p === "/api/auth/perfil" && method === "PUT") {
    const b = body as { nombre?: string; apellido?: string; telefono?: string };
    if (!b || Object.keys(b).length === 0) throw err("Mandá al menos un campo", 400);
    return {
      id_usuario: 1, firebase_uid: "mock", nombre: b.nombre ?? "Joaquín", apellido: b.apellido ?? "Test", dni: "30123456",
      email: "joaco@fleter.com", telefono: b.telefono ?? "+5491112345678", rol: "CLIENTE", fecha_registro: "2026-01-15T00:00:00.000Z",
    };
  }
  if (p === "/api/auth/cuenta" && method === "DELETE") {
    if (soyDueno() && MIEMBROS.length > 1) {
      throw err("Sos el dueño de tu PyME y tiene otros miembros: transferí la propiedad antes de borrar tu cuenta.", 409, { codigo: "DUENO_CON_MIEMBROS" });
    }
    return { mensaje: "Cuenta eliminada", viajes_cancelados: [], series_borradas: [], pymes_suspendidas: soyDueno() ? [1] : [] };
  }
  if (p === "/api/organizaciones/1" && method === "PUT") {
    exigir("DUENO");
    Object.assign(ORG, body, { actualizado_en: new Date().toISOString() });
    return orgVista();
  }
  if (p === "/api/organizaciones/1") return orgVista();
  if (p === "/api/organizaciones/1/miembros") {
    if (soyDueno()) return MIEMBROS;
    return MIEMBROS.map((m) => {
      const sinContacto = { ...m };
      delete sinContacto.email;
      delete sinContacto.telefono;
      return sinContacto;
    });
  }
  const perm = p.match(/^\/api\/organizaciones\/1\/miembros\/(\d+)\/permisos$/);
  if (perm && method === "PUT") {
    exigir("DUENO");
    const m = MIEMBROS.find((x) => x.id_usuario === Number(perm[1]));
    if (!m) throw err("Miembro no encontrado", 404);
    if (m.es_dueno) throw err("Al dueño no se le cambian los permisos: los tiene todos siempre", 400);
    const lista = (body as { permisos: Permiso[] }).permisos;
    const antes = { es_dueno: false, permisos: m.permisos_efectivos ?? [] };
    m.permisos = PERMISOS.filter((x) => lista.includes(x));
    m.permisos_efectivos = efectivos(m.permisos);
    registrarHistorial("PERMISOS", m, antes, { es_dueno: false, permisos: m.permisos_efectivos });
    return { mensaje: "Permisos actualizados", id_usuario: m.id_usuario, es_dueno: false, permisos: m.permisos, permisos_efectivos: m.permisos_efectivos };
  }
  if (p === "/api/organizaciones/1/transferir" && method === "POST") {
    exigir("DUENO");
    const id = (body as { id_usuario: number }).id_usuario;
    const nuevo = MIEMBROS.find((x) => x.id_usuario === id);
    if (!nuevo) throw err("Miembro no encontrado", 404);
    if (nuevo.es_dueno) throw err("Ya sos el dueño de esta PyME", 400);
    const anterior = MIEMBROS.find((x) => x.es_dueno)!;
    const antesNuevo = { es_dueno: false, permisos: nuevo.permisos_efectivos ?? [] };
    Object.assign(anterior, { es_dueno: false, rol: "MIEMBRO", permisos: [...PERMISOS], permisos_efectivos: [...PERMISOS] });
    Object.assign(nuevo, { es_dueno: true, rol: "RESPONSABLE", permisos: [...PERMISOS], permisos_efectivos: [...PERMISOS] });
    registrarHistorial("TRANSFERIR", nuevo, antesNuevo, { es_dueno: true, permisos: [...PERMISOS] });
    registrarHistorial("TRANSFERIR", anterior, { es_dueno: true, permisos: [...PERMISOS] }, { es_dueno: false, permisos: [...PERMISOS] });
    return { mensaje: "Propiedad transferida", id_organizacion: 1, id_dueno: nuevo.id_usuario, dueno_anterior: anterior.id_usuario };
  }
  if (p === "/api/organizaciones/1/permisos/historial") {
    exigir("DUENO");
    const q = new URLSearchParams(path.split("?")[1] ?? "");
    const page = Math.max(1, Number(q.get("page") ?? 1));
    const limit = Math.min(100, Math.max(1, Number(q.get("limit") ?? 20)));
    return { page, limit, total: HISTORIAL.length, items: HISTORIAL.slice((page - 1) * limit, page * limit) };
  }
  const baja = p.match(/^\/api\/organizaciones\/1\/miembros\/(\d+)$/);
  if (baja && method === "DELETE") {
    exigir("DUENO");
    const i = MIEMBROS.findIndex((x) => x.id_usuario === Number(baja[1]));
    if (i < 0) throw err("Miembro no encontrado", 404);
    if (MIEMBROS[i].es_dueno) throw err("Sos el dueño de esta PyME: transferí la propiedad antes de irte.", 409);
    const [m] = MIEMBROS.splice(i, 1);
    registrarHistorial("SACAR", m, { es_dueno: false, permisos: m.permisos_efectivos ?? [] }, null);
    return { mensaje: "Miembro eliminado", id_usuario: m.id_usuario };
  }
  if (p === "/api/organizaciones/1/salir" && method === "POST") {
    if (soyDueno()) throw err("Sos el dueño de esta PyME: transferí la propiedad antes de irte.", 409);
    return { mensaje: "Saliste de la PyME", id_organizacion: 1 };
  }
  if (p === "/api/organizaciones/1/analytics") {
    exigir("ANALYTICS");
    return analyticsMock(new URLSearchParams(path.split("?")[1] ?? ""));
  }
  const revocar = p.match(/^\/api\/organizaciones\/1\/invitaciones\/(\d+)$/);
  if (revocar && method === "DELETE") {
    const i = INVITACIONES.findIndex((x) => x.id_invitacion === Number(revocar[1]));
    if (i >= 0) INVITACIONES.splice(i, 1);
    return { mensaje: "Invitacion revocada", id_invitacion: Number(revocar[1]) };
  }
  if (p === "/api/organizaciones/1/invitaciones" && method === "GET") {
    exigir("DUENO", "CHOFERES");
    return INVITACIONES.filter((x) => soyDueno() || x.tipo === "CHOFER");
  }
  if (p === "/api/organizaciones/1/invitaciones" && method === "POST") {
    const b = body as { tipo: "MIEMBRO" | "CHOFER"; permisos?: Permiso[] };
    const tipo = b.tipo;
    if (tipo === "MIEMBRO") exigir("DUENO");
    else exigir("CHOFERES");
    if (tipo === "CHOFER" && b.permisos) throw err("permisos solo aplica a invitaciones de MIEMBRO", 400);
    const permisos = tipo === "MIEMBRO" ? b.permisos ?? ["VER_VIAJES", "ANALYTICS"] : undefined;
    const id = 100 + INVITACIONES.length;
    const letras = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    const codigo = Array.from({ length: 10 }, (_, i) => letras[(id * 7 + i * 13 + Date.now()) % letras.length]).join("");
    INVITACIONES.push({
      id_invitacion: id,
      tipo,
      permisos,
      fecha_creacion: new Date().toISOString(),
      fecha_vencimiento: new Date(Date.now() + 72 * 3600 * 1000).toISOString(),
      creada_por: { id_usuario: 1, nombre: "Joaquín", apellido: "Test" },
    });
    if (tipo === "MIEMBRO") registrarHistorial("INVITAR", null, null, { es_dueno: false, permisos: efectivos(permisos ?? []) });
    return {
      id_invitacion: id,
      tipo,
      codigo: `${codigo.slice(0, 5)}-${codigo.slice(5)}`,
      permisos,
      fecha_creacion: new Date().toISOString(),
      fecha_vencimiento: new Date(Date.now() + 72 * 3600 * 1000).toISOString(),
    };
  }
  const vista = p.match(/^\/api\/organizaciones\/1\/choferes\/(\d+)\/desvinculacion$/);
  if (vista) {
    exigir("CHOFERES");
    const id = Number(vista[1]);
    if (!CHOFERES.some((c) => c.id_conductor === id)) throw err("No hay un vinculo activo con ese chofer", 404);
    const suyos = VIAJES.filter((v) => v.id_conductor === id);
    return {
      viajes_a_cancelar: suyos.filter((v) => v.estado === "ASIGNADO" || v.estado === "CONFIRMADO").map((v) => v.id_viaje),
      en_curso: suyos.find((v) => GRUPOS.en_curso.includes(v.estado))?.id_viaje ?? null,
      series_a_borrar: SERIES.filter((x) => x.id_conductor === id && x.estado === "ACTIVA").map((x) => x.id_serie),
    };
  }
  const desv = p.match(/^\/api\/organizaciones\/1\/choferes\/(\d+)$/);
  if (desv && method === "DELETE") {
    exigir("CHOFERES");
    const i = CHOFERES.findIndex((c) => c.id_conductor === Number(desv[1]));
    if (i < 0) throw err("No hay un vinculo activo con ese chofer", 404);
    const enCurso = VIAJES.find((v) => v.id_conductor === Number(desv[1]) && GRUPOS.en_curso.includes(v.estado));
    if (enCurso) {
      throw err("El chofer tiene un viaje en curso: cancelalo o esperá a que termine para desvincularlo.", 409, { en_curso: enCurso.id_viaje });
    }
    const viajes_cancelados = VIAJES.filter((v) => v.id_conductor === Number(desv[1]) && (v.estado === "ASIGNADO" || v.estado === "CONFIRMADO")).map((v) => {
      v.estado = "CANCELADO";
      v.causa_cancelacion = "DESVINCULACION";
      return v.id_viaje;
    });
    CHOFERES.splice(i, 1);
    const series_borradas = SERIES.filter((x) => x.id_conductor === Number(desv[1]) && x.estado === "ACTIVA").map((x) => {
      x.estado = "BORRADA";
      return x.id_serie;
    });
    return { mensaje: "Chofer desvinculado", id_conductor: Number(desv[1]), viajes_cancelados, series_borradas };
  }
  if (p === "/api/organizaciones/1/choferes") {
    exigir("CHOFERES", "GESTIONAR_VIAJES");
    return CHOFERES;
  }

  // Lecturas de viajes, lugares y series: VER_VIAJES. Todo lo que cambia algo: GESTIONAR_VIAJES y no
  // estar suspendida (cancelar sigue permitido aunque esté suspendida).
  if (/^\/api\/organizaciones\/1\/(viajes|lugares|series)/.test(p)) {
    if (method === "GET") exigir("VER_VIAJES");
    else {
      exigir("GESTIONAR_VIAJES");
      if (!/\/cancelar$/.test(p)) noSuspendida();
    }
  }

  if (p === "/api/organizaciones/1/lugares" && method === "GET") {
    return LUGARES.filter((l) => l.activo).sort((a, b) => a.nombre.localeCompare(b.nombre));
  }
  const nombreTomado = (nombre: string, salvo?: number) =>
    LUGARES.some((l) => l.activo && l.id_lugar !== salvo && l.nombre.toLowerCase() === nombre.trim().toLowerCase());
  if (p === "/api/organizaciones/1/lugares" && method === "POST") {
    const b = body as LugarNuevo;
    if (nombreTomado(b.nombre)) throw err("Ya existe un lugar con ese nombre", 400);
    const ahora = new Date().toISOString();
    const l: Lugar = { id_lugar: 40 + LUGARES.length + 10, id_organizacion: 1, ...b, nombre: b.nombre.trim(), activo: true, creado_en: ahora, actualizado_en: ahora };
    LUGARES.push(l);
    return l;
  }
  const lu = p.match(/^\/api\/organizaciones\/1\/lugares\/(\d+)$/);
  if (lu) {
    const l = LUGARES.find((x) => x.id_lugar === Number(lu[1]) && x.activo);
    if (!l) throw err("Lugar no encontrado", 404);
    if (method === "PUT") {
      const b = body as Partial<LugarNuevo>;
      if (b.nombre && nombreTomado(b.nombre, l.id_lugar)) throw err("Ya existe un lugar con ese nombre", 400);
      Object.assign(l, b, { actualizado_en: new Date().toISOString() });
      return l;
    }
    if (method === "DELETE") {
      l.activo = false;
      return { mensaje: "Lugar borrado", id_lugar: l.id_lugar };
    }
  }

  if (p === "/api/organizaciones/1/series" && method === "GET") {
    const estado = new URLSearchParams(path.split("?")[1] ?? "").get("estado");
    return SERIES.filter((x) => !estado || x.estado === estado)
      .sort((a, b) => b.id_serie - a.id_serie)
      .map(resumenSerie);
  }
  if (p === "/api/organizaciones/1/series" && method === "POST") {
    const b = body as SerieNueva;
    const ch = CHOFERES.find((c) => c.id_conductor === b.id_conductor);
    if (!ch) throw err("El chofer no esta vinculado a esta PyME", 400);
    validarTextos(b);
    const { fechas, ajustadas } = fechasDeSerie(b);
    const ahora = Date.now();
    const salteadas: { fecha: string; fecha_programada: string; motivo: "PASADA" }[] = [];
    const programadas: string[] = [];
    for (const f of fechas) {
      const fp = new Date(`${f}T${b.hora}:00-03:00`).toISOString();
      if (new Date(fp).getTime() <= ahora) salteadas.push({ fecha: f, fecha_programada: fp, motivo: "PASADA" });
      else programadas.push(fp);
    }
    if (programadas.length === 0) {
      throw Object.assign(err("La serie no genera ningun viaje en esa ventana", 400), { salteadas });
    }
    const id_serie = 38 + SERIES.length;
    const plantilla = paradasDelBody(0, programadas[0], b.paradas);
    const serie: Serie = {
      id_serie, id_organizacion: 1, id_creador: 1, id_conductor: ch.id_conductor,
      conductor: { id_conductor: ch.id_conductor, id_usuario: ch.id_usuario, nombre: ch.nombre, apellido: ch.apellido },
      frecuencia: b.frecuencia, dias_semana: b.dias_semana ?? [], dia_semana: b.dia_semana ?? null, dia_mes: b.dia_mes ?? null,
      hora: b.hora, zona_horaria: "America/Argentina/Buenos_Aires",
      fecha_desde: b.fecha_desde, fecha_hasta: b.fecha_hasta ?? fechaAR(new Date(new Date(`${b.fecha_desde}T12:00:00Z`).getTime() + 30 * 86400_000)),
      paradas: plantilla.map((x) => ({ orden: x.orden, lat: x.latitud, lng: x.longitud, direccion: x.direccion, id_lugar: x.id_lugar ?? null, lugar: x.lugar ?? null })),
      motivo: b.motivo.trim(), descripcion: b.descripcion.trim(), ...declarados(b),
      estado: "ACTIVA", fecha_baja: null, creado_en: new Date().toISOString(), actualizado_en: new Date().toISOString(),
    };
    SERIES.push(serie);
    const viajes = programadas.map((fp) => {
      const id = 500 + VIAJES.length + 1;
      const v = viajeBase(id, "ASIGNADO", 0, {
        id_conductor: ch.id_conductor,
        conductor: { id_conductor: ch.id_conductor, id_usuario: ch.id_usuario, nombre: ch.nombre, apellido: ch.apellido, telefono: ch.telefono },
        fecha_programada: fp,
        motivo: b.motivo.trim(),
        descripcion: b.descripcion.trim(),
        ...declarados(b),
        paradas: paradasDelBody(id, fp, b.paradas),
        id_serie,
      });
      v.estimado = tiemposViaje(v.paradas);
      conPrecioV2(v);
      VIAJES.push(v);
      return v;
    });
    return { serie, viajes, salteadas, ajustadas };
  }
  const se = p.match(/^\/api\/organizaciones\/1\/series\/(\d+)(\/cancelar)?$/);
  if (se) {
    const serie = SERIES.find((x) => x.id_serie === Number(se[1]));
    if (!serie) throw err("Serie no encontrada", 404);
    if (se[2] && method === "POST") {
      if (serie.estado !== "ACTIVA") throw err(`No se puede cancelar una serie en estado ${serie.estado}`, 400);
      serie.estado = "CANCELADA";
      serie.fecha_baja = new Date().toISOString();
      return { mensaje: "Serie cancelada. Sus viajes no se modificaron", id_serie: serie.id_serie, estado: "CANCELADA", fecha_baja: serie.fecha_baja };
    }
    return { ...serie, viajes: VIAJES.filter((v) => v.id_serie === serie.id_serie).sort((a, b) => a.fecha_programada.localeCompare(b.fecha_programada)) };
  }
  if (p === "/api/organizaciones/1/viajes" && method === "GET") {
    const q = new URLSearchParams(path.split("?")[1] ?? "");
    const grupo = q.get("grupo");
    const estado = q.get("estado");
    return VIAJES.filter((v) =>
      grupo ? GRUPOS[grupo]?.includes(v.estado) : estado ? v.estado === estado : true
    ).sort((a, b) => b.id_viaje - a.id_viaje);
  }
  if (p === "/api/organizaciones/1/viajes" && method === "POST") {
    const b = body as NuevoViajePyme;
    const ch = CHOFERES.find((c) => c.id_conductor === b.id_conductor);
    if (!ch) throw err("El chofer no esta vinculado a esta PyME", 400);
    validarTextos(b);
    const id = 500 + VIAJES.length + 1;
    const v = viajeBase(id, "ASIGNADO", 0, {
      id_conductor: ch.id_conductor,
      conductor: { id_conductor: ch.id_conductor, id_usuario: ch.id_usuario, nombre: ch.nombre, apellido: ch.apellido, telefono: ch.telefono },
      fecha_programada: b.fecha_programada,
      motivo: b.motivo.trim(),
      descripcion: b.descripcion.trim(),
      ...declarados(b),
      paradas: paradasDelBody(id, b.fecha_programada, b.paradas),
    });
    v.estimado = tiemposViaje(v.paradas);
    conPrecioV2(v);
    VIAJES.push(v);
    return v;
  }
  if (p === "/api/organizaciones/1/viajes/estimar-precio" && method === "POST") {
    const b = body as EstimarPrecioBody;
    const d = desgloseMock(b, b.paradas.length, b.paradas.some((x) => x.acceso === "ESCALERA"));
    const inicio = b.fecha_programada ?? new Date().toISOString();
    const paradas = paradasDelBody(0, inicio, b.paradas);
    // Pisos: más tiempo de peón por escalera que por ascensor (sólo para que el MOCK se mueva).
    const extraPisos = b.paradas.reduce((s, x) => s + (x.pisos ?? 0) * (x.acceso === "ESCALERA" ? 10 : x.acceso === "ASCENSOR" ? 4 : 0), 0) / 60;
    const t = tiemposViaje(paradas);
    const estimado = { ...t, peon_horas: t.peon_horas + extraPisos, total_horas: t.total_horas + extraPisos, horas_precio: t.manejo_horas, inicio_estimado: inicio, fin_estimado: plus(inicio, Math.round((t.total_horas + extraPisos) * 60)) };
    return {
      version_precio: 3, zona: "CABA", total: d.total, bajo: d.bajo, alto: d.alto, desglose: d,
      peajes: { pyme: b.peajes_estimados ?? null, google: null, google_ida: null, usados: d.peajes, fuente: d.fuente_peajes, incompleto: null, error: false },
      estimado,
    };
  }
  if (p === "/api/organizaciones/1/viajes/precio-pagado/pendientes") {
    const vs = VIAJES.filter((v) => v.estado === "FINALIZADO" && !PRECIOS_PAGADOS.has(v.id_viaje));
    return {
      total: vs.length, page: 1, limit: 50,
      viajes: vs.map((v) => ({
        id_viaje: v.id_viaje, fecha_programada: v.fecha_programada, fecha_fin: v.fecha_programada,
        editable_hasta: plus(v.fecha_programada, 30 * 24 * 60), motivo: v.motivo ?? null,
        origen: v.paradas[0]?.direccion ?? null, destino: v.paradas[v.paradas.length - 1]?.direccion ?? null,
        cantidad_paradas: v.paradas.length, version_precio: v.version_precio ?? null, precio_estimado: v.precio_estimado ?? null,
        rango: v.precio_estimado_min != null ? { bajo: v.precio_estimado_min, alto: v.precio_estimado_max! } : null,
        precio_real: v.precio_real ?? null,
      })),
    };
  }
  const vi = p.match(/^\/api\/organizaciones\/1\/viajes\/(\d+)(\/\w+(-\w+)?)?$/);
  if (vi) {
    const v = VIAJES.find((x) => x.id_viaje === Number(vi[1]));
    if (!v) throw err("Viaje no encontrado", 404);
    const sub = vi[2];
    const final = ["FINALIZADO", "CANCELADO", "RECHAZADO", "VENCIDO"].includes(v.estado);
    const volverAAsignado = () => {
      v.estado = "ASIGNADO";
      v.id_vehiculo = null;
      v.vehiculo = null;
      v.fecha_confirmacion = null;
      v.historial_estados.push({ id_historial: Date.now(), id_viaje: v.id_viaje, estado: "ASIGNADO", fecha: new Date().toISOString(), id_usuario: 1, origen: "CLIENTE" });
    };
    if (!sub && method === "GET") return v;
    if (!sub && method === "PUT") {
      if (v.estado !== "ASIGNADO" && v.estado !== "CONFIRMADO") {
        throw err(`Solo se puede editar un viaje ASIGNADO o CONFIRMADO; este esta en estado ${v.estado}`, 400);
      }
      const b = body as EdicionViajePyme;
      if (Object.keys(b).length === 0) throw err("Mandá al menos un campo para editar (paradas, fecha_programada, motivo o descripcion)", 400);
      validarTextos(b, true);
      // Estado resultante: el viaje tiene que quedar con motivo y descripción.
      if (b.motivo === undefined && !v.motivo) throw err("El viaje no tiene motivo: completalo para poder editarlo", 400);
      if (b.fecha_programada) v.fecha_programada = b.fecha_programada;
      if (b.motivo !== undefined) v.motivo = b.motivo.trim();
      if (b.descripcion !== undefined) v.descripcion = b.descripcion.trim();
      Object.assign(v, declarados(b));
      if (b.paradas || b.fecha_programada) {
        const actuales: ParadaNueva[] = v.paradas.map((x) =>
          x.id_lugar ? { id_lugar: x.id_lugar } : { lat: x.latitud, lng: x.longitud, direccion: x.direccion ?? undefined }
        );
        v.paradas = paradasDelBody(v.id_viaje, v.fecha_programada, b.paradas ?? actuales);
        v.estimado = tiemposViaje(v.paradas);
      }
      conPrecioV2(v);
      if (v.estado === "CONFIRMADO") volverAAsignado();
      return v;
    }
    if (sub === "/reasignar" && method === "POST") {
      if (v.estado !== "ASIGNADO" && v.estado !== "CONFIRMADO") {
        throw err(`Solo se puede reasignar un viaje ASIGNADO o CONFIRMADO; este esta en estado ${v.estado}`, 400);
      }
      const idc = (body as { id_conductor: number }).id_conductor;
      if (idc === v.id_conductor) throw err("El viaje ya esta asignado a ese chofer", 400);
      const ch = CHOFERES.find((c) => c.id_conductor === idc);
      if (!ch) throw err("El chofer no esta vinculado a esta PyME", 400);
      v.id_conductor = ch.id_conductor;
      v.conductor = { id_conductor: ch.id_conductor, id_usuario: ch.id_usuario, nombre: ch.nombre, apellido: ch.apellido, telefono: ch.telefono };
      volverAAsignado();
      return v;
    }
    if (sub === "/cancelar" && method === "POST") {
      if (final) throw err(`No se puede cancelar un viaje en estado ${v.estado}`, 400);
      v.estado = "CANCELADO";
      v.causa_cancelacion = "ORGANIZACION";
      v.motivo_cancelacion = (body as { motivo?: string })?.motivo ?? null;
      v.historial_estados.push({ id_historial: Date.now(), id_viaje: v.id_viaje, estado: "CANCELADO", fecha: new Date().toISOString(), id_usuario: 1, origen: "CLIENTE" });
      return { mensaje: "Viaje cancelado", id_viaje: v.id_viaje, estado: "CANCELADO", causa_cancelacion: "ORGANIZACION" };
    }
    if (sub === "/costo-acumulado") {
      return { precio_acumulado: v.precio_estimado ?? 0, version_precio: 2, desglose: v.precio_estimado_desglose ?? null };
    }
    if (sub === "/finalizar" && method === "POST") {
      if (v.estado === "FINALIZADO") throw err(`El viaje ya fue cerrado ${v.cerrado_por === "ORGANIZACION" ? "por la empresa" : v.cerrado_por === "AUTOMATICO" ? "automaticamente" : "por el chofer"}`, 409);
      if (!["CARGANDO", "EN_RUTA", "DESCARGANDO"].includes(v.estado)) throw err(`No se puede finalizar un viaje en estado ${v.estado}`, 400);
      if (!v.cierre?.cierre_manual_habilitado) {
        throw err("El chofer todavia no llego a la ultima parada: no se puede finalizar el viaje", 409);
      }
      const ultima = v.paradas[v.paradas.length - 1];
      const salida = ultima.salida_detectada ?? null;
      Object.assign(ultima, { estado: "ENTREGADO", salida_real: salida, origen_salida: salida ? "GPS" : null, peon_medido: !!salida });
      const corte = salida ?? v.cierre.hora_prevista_fin ?? new Date().toISOString();
      v.estado = "FINALIZADO";
      v.cerrado_por = "ORGANIZACION";
      v.fecha_corte_precio = corte;
      v.precio_real = v.precio_estimado ?? 0;
      v.precio_medido_desglose = v.precio_estimado_desglose
        ? { ...(v.precio_estimado_desglose as DesglosePrecioV2), entradas: { fuente_km: "GPS" } }
        : null;
      v.remito_url = "https://example.com/remito.pdf";
      v.precio_pagado_pendiente = true;
      v.cierre = { ...v.cierre, cerrado_por: "ORGANIZACION", cierre_manual_desde: null, cierre_manual_habilitado: false, cierre_automatico_en: null, fecha_corte_precio: corte };
      v.historial_estados.push({ id_historial: Date.now(), id_viaje: v.id_viaje, estado: "FINALIZADO", fecha: new Date().toISOString(), id_usuario: 1, origen: "CLIENTE" });
      return {
        mensaje: "Viaje finalizado", id_viaje: v.id_viaje, estado: "FINALIZADO", cerrado_por: "ORGANIZACION",
        precio_real: v.precio_real, remito_url: v.remito_url, salida_real: salida, origen_salida: salida ? "GPS" : null,
        peon_medido: !!salida, fecha_corte_precio: corte, estimado: v.estimado ?? null, real: v.real ?? null,
      };
    }
    if (sub === "/precio-pagado") {
      const editable_hasta = plus(v.fecha_corte_precio ?? v.fecha_programada, 30 * 24 * 60);
      const editable = v.estado === "FINALIZADO" && new Date(editable_hasta).getTime() > Date.now();
      if (method === "PUT") {
        if (v.estado !== "FINALIZADO") throw err("Solo se puede cargar el precio pagado de un viaje finalizado", 400);
        if (!editable) throw err("El plazo para cargar el precio pagado vencio: se puede cargar hasta 30 dias despues del fin del viaje", 409);
        const b = body as PrecioPagadoBody;
        const previo = PRECIOS_PAGADOS.get(v.id_viaje);
        const ahora = new Date().toISOString();
        const pp: PrecioPagado = {
          monto: b.monto, incluye_iva: b.incluye_iva, monto_peajes: b.monto_peajes ?? null, metodo_pago: b.metodo_pago ?? null,
          ayudantes_reales: b.ayudantes_reales ?? null, comentario: b.comentario ?? null, id_usuario: 1,
          creado_en: previo?.creado_en ?? ahora, actualizado_en: ahora, ediciones: previo ? (previo.ediciones ?? 0) + 1 : 0,
        };
        PRECIOS_PAGADOS.set(v.id_viaje, pp);
        v.precio_pagado = pp;
        v.precio_pagado_pendiente = false;
        return { id_viaje: v.id_viaje, precio_pagado: pp, precio_pagado_pendiente: false, editable, editable_hasta, creado: !previo };
      }
      const pp = PRECIOS_PAGADOS.get(v.id_viaje) ?? null;
      return { id_viaje: v.id_viaje, precio_pagado: pp, precio_pagado_pendiente: v.estado === "FINALIZADO" && !pp && editable, editable, editable_hasta };
    }
    if (sub === "/remito") {
      if (v.estado !== "FINALIZADO") throw err("El remito solo esta disponible para viajes finalizados", 400);
      return { remito_url: v.remito_url };
    }
  }
  if (p === "/api/choferes/mis-organizaciones") {
    return [{ id_organizacion: 1, nombre: ORG.nombre, fecha_alta: "2026-10-03T12:00:00.000Z" }];
  }
  if (p === "/api/choferes/viajes" && method === "GET") {
    const grupo = new URLSearchParams(path.split("?")[1] ?? "").get("grupo");
    const G: Record<string, ViajePyme["estado"][]> = {
      asignados: ["ASIGNADO"],
      confirmados: ["CONFIRMADO"],
      en_curso: GRUPOS.en_curso,
      historial: GRUPOS.historial,
    };
    return VIAJES.filter((v) => (grupo ? G[grupo]?.includes(v.estado) : true))
      .sort((a, b) => new Date(a.fecha_programada).getTime() - new Date(b.fecha_programada).getTime())
      .map(paraChofer);
  }
  const vc = p.match(/^\/api\/choferes\/viajes\/(\d+)(\/\w+)?$/);
  if (vc) {
    const v = VIAJES.find((x) => x.id_viaje === Number(vc[1]));
    if (!v) throw err("Viaje no encontrado", 404);
    const sub = vc[2];
    const hist = (estado: ViajePyme["estado"]) =>
      v.historial_estados.push({ id_historial: Date.now(), id_viaje: v.id_viaje, estado, fecha: new Date().toISOString(), id_usuario: 12, origen: "CONDUCTOR" });
    if (!sub) return paraChofer(v);
    if (sub === "/confirmar") {
      if (v.estado !== "ASIGNADO") throw err(`No se puede confirmar un viaje en estado ${v.estado}`, 400);
      const idv = (body as { id_vehiculo: number }).id_vehiculo;
      const veh = CHOFERES[0].vehiculos.find((x) => x.id_vehiculo === idv);
      if (!veh) throw err("El vehiculo no es tuyo", 400);
      v.estado = "CONFIRMADO";
      v.id_vehiculo = idv;
      v.vehiculo = { id_vehiculo: idv, patente: veh.patente, marca: veh.marca, modelo: veh.modelo, anio: veh.anio, color: veh.color, tipo_vehiculo: veh.tipo_vehiculo };
      v.fecha_confirmacion = new Date().toISOString();
      hist("CONFIRMADO");
      return { mensaje: "Viaje confirmado", id_viaje: v.id_viaje, estado: "CONFIRMADO" };
    }
    if (sub === "/rechazar") {
      if (v.estado !== "ASIGNADO") throw err(`No se puede rechazar un viaje en estado ${v.estado}`, 400);
      v.estado = "RECHAZADO";
      v.fecha_rechazo = new Date().toISOString();
      hist("RECHAZADO");
      return { mensaje: "Viaje rechazado", id_viaje: v.id_viaje, estado: "RECHAZADO" };
    }
    if (sub === "/cancelar") {
      if (v.estado !== "ASIGNADO" && v.estado !== "CONFIRMADO") {
        throw err("El viaje ya esta en curso: no lo podes cancelar. Pedile a la PyME que lo cancele", 400);
      }
      v.estado = "CANCELADO";
      v.causa_cancelacion = "CHOFER";
      hist("CANCELADO");
      return { mensaje: "Viaje cancelado", id_viaje: v.id_viaje, estado: "CANCELADO", causa_cancelacion: "CHOFER" };
    }
  }
  const desvChofer = p.match(/^\/api\/choferes\/mis-organizaciones\/(\d+)$/);
  if (desvChofer && method === "DELETE") {
    return { mensaje: "Te desvinculaste de la PyME", id_organizacion: Number(desvChofer[1]), viajes_cancelados: [], series_borradas: [] };
  }
  return undefined;
}

/** Como el backend (Precio v2): el chofer no recibe precios, peajes ni datos del creador. */
const OCULTO_AL_CHOFER: (keyof ViajePyme)[] = [
  "precio_estimado", "precio_real", "creador", "version_precio", "precio_estimado_min", "precio_estimado_max",
  "precio_estimado_desglose", "precio_medido", "precio_medido_desglose", "peajes_estimados", "fuente_peajes",
  "peajes_google_ida", "peajes_google_incompleto", "precio_pagado", "precio_pagado_pendiente",
];
function paraChofer(v: ViajePyme): ViajePyme {
  const copia: Partial<ViajePyme> = { ...v };
  for (const k of OCULTO_AL_CHOFER) delete copia[k];
  copia.paradas = v.paradas.map((p) => {
    const q = { ...p };
    delete q.id_lugar;
    delete q.lugar;
    return q;
  });
  return copia as ViajePyme;
}

export function esRutaPymeMock(path: string): boolean {
  return /^\/api\/(organizaciones|invitaciones|choferes)(\/|\?|$)/.test(path) || /^\/api\/auth\/(perfil|cuenta)$/.test(path);
}

// ── Analytics (MOCK) ────────────────────────────────────────────────────

const DIA_MS = 86400_000;
const isoDia = (d: Date) => d.toISOString().slice(0, 10);
const desdeIso = (s: string) => new Date(`${s}T12:00:00Z`);

/** Número "aleatorio" estable para una fecha, así el gráfico no cambia en cada render. */
function semilla(s: string, max: number) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973;
  return h % (max + 1);
}

function resumenRango(desde: Date, hasta: Date) {
  let solicitados = 0, finalizados = 0, gasto = 0, cancelados = 0, aTiempo = 0, iniciados = 0;
  const hoy = new Date();
  for (let d = new Date(desde); d <= hasta; d = new Date(d.getTime() + DIA_MS)) {
    const k = isoDia(d);
    const n = semilla(k, 5);
    solicitados += n;
    const pasado = d <= hoy;
    const f = pasado ? Math.max(0, n - semilla(`${k}c`, 1)) : 0;
    finalizados += f;
    cancelados += pasado && n > 3 ? 1 : 0;
    iniciados += f;
    aTiempo += Math.max(0, f - semilla(`${k}t`, 1));
    gasto += f * (110000 + semilla(`${k}g`, 8) * 9000);
  }
  return { solicitados, finalizados, cancelados, gasto, aTiempo, iniciados };
}

function analyticsMock(q: URLSearchParams): AnalyticsPyme {
  const hoy = new Date();
  const mesIni = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), 1, 12));
  const mesFin = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth() + 1, 0, 12));
  const todo = q.has("hasta") && !q.has("desde");
  const desde = q.get("desde") ? desdeIso(q.get("desde")!) : todo ? desdeIso("2026-09-28") : mesIni;
  const hasta = q.get("hasta") ? desdeIso(q.get("hasta")!) : todo ? new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), hoy.getUTCDate(), 12)) : mesFin;
  const dias = Math.round((hasta.getTime() - desde.getTime()) / DIA_MS) + 1;
  const agrupar = (q.get("agrupar") as AnalyticsPyme["rango"]["agrupar"]) ?? (dias <= 14 ? "dia" : dias <= 92 ? "semana" : "mes");

  const evolucion: AnalyticsPyme["evolucion"] = [];
  let ini = new Date(desde);
  while (ini <= hasta) {
    let fin: Date;
    if (agrupar === "dia") fin = new Date(ini);
    else if (agrupar === "semana") fin = new Date(Math.min(ini.getTime() + 6 * DIA_MS, hasta.getTime()));
    else fin = new Date(Math.min(Date.UTC(ini.getUTCFullYear(), ini.getUTCMonth() + 1, 0, 12), hasta.getTime()));
    const r = resumenRango(ini, fin);
    const dd = (d: Date) => `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    const etiqueta = agrupar === "dia" ? dd(ini) : agrupar === "semana" ? `${dd(ini)}–${dd(fin)}` : ini.toLocaleDateString("es-AR", { month: "short", year: "numeric", timeZone: "UTC" });
    evolucion.push({ desde: isoDia(ini), hasta: isoDia(fin), etiqueta, solicitados: r.solicitados, finalizados: r.finalizados, gasto: r.gasto });
    ini = new Date(fin.getTime() + DIA_MS);
  }

  const r = resumenRango(desde, hasta);
  const pendientes = Math.max(0, r.solicitados - r.finalizados - r.cancelados);
  const punt = (x: typeof r) => ({ iniciados: x.iniciados, A_TIEMPO: x.aTiempo, TARDE: x.iniciados - x.aTiempo, MUY_TARDE: 0, SIN_DATO: 0 });
  const anteriorHasta = new Date(desde.getTime() - DIA_MS);
  const anteriorDesde = new Date(anteriorHasta.getTime() - (dias - 1) * DIA_MS);
  const ra = resumenRango(anteriorDesde, anteriorHasta);
  const conVer = MOCK_ES_DUENO || MOCK_PERMISOS.includes("VER_VIAJES");
  const extremo = (monto: number, origen: string, destino: string, id_viaje: number) =>
    r.finalizados === 0 ? null : { monto, fecha: desde.toISOString(), zona: "CABA", ...(conVer ? { id_viaje, origen, destino } : {}) };

  return {
    id_organizacion: 1,
    rango: { desde: todo ? null : isoDia(desde), hasta: isoDia(hasta), todo, agrupar, dias, zona_horaria: "America/Argentina/Buenos_Aires", criterio: "fecha_programada" },
    total_gastado: r.gasto,
    costo_promedio: r.finalizados ? Math.round(r.gasto / r.finalizados) : null,
    solicitados: r.solicitados,
    finalizados: r.finalizados,
    cancelados: r.cancelados,
    tasa_cancelacion: r.solicitados ? Math.round((r.cancelados / r.solicitados) * 1000) / 1000 : null,
    puntualidad: punt(r),
    por_estado: { ASIGNADO: Math.ceil(pendientes * 0.6), CONFIRMADO: Math.floor(pendientes * 0.4), FINALIZADO: r.finalizados, CANCELADO: r.cancelados, RECHAZADO: r.solicitados > 20 ? 1 : 0, VENCIDO: r.solicitados > 30 ? 1 : 0 },
    duracion_promedio_min: r.finalizados ? 121 : null,
    duracion_viajes_medidos: r.finalizados,
    evolucion,
    flete_mas_caro: extremo(190000, "Barracas, CABA", "Parque Industrial Pilar", 1612),
    flete_mas_barato: extremo(71000, "Av. Corrientes 1234, CABA", "Av. Warnes 1840, CABA", 1590),
    periodo_anterior: todo
      ? null
      : {
          desde: isoDia(anteriorDesde), hasta: isoDia(anteriorHasta), total_gastado: ra.gasto,
          costo_promedio: ra.finalizados ? Math.round(ra.gasto / ra.finalizados) : null,
          solicitados: ra.solicitados, finalizados: ra.finalizados, cancelados: ra.cancelados,
          tasa_cancelacion: ra.solicitados ? Math.round((ra.cancelados / ra.solicitados) * 1000) / 1000 : null,
          puntualidad: punt(ra),
        },
  };
}

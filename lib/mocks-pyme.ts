import type {
  Chofer,
  EdicionViajePyme,
  NuevoViajePyme,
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
} from "./types-pyme";
import { MAX_PARADAS } from "./types-pyme";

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
  mi_rol: "RESPONSABLE",
};

const MIEMBROS: Miembro[] = [
  { id_usuario: 1, nombre: "Joaquín", apellido: "Test", email: "joaco@fleter.com", telefono: null, rol: "RESPONSABLE", fecha_alta: "2026-10-01T12:00:00.000Z" },
  { id_usuario: 10, nombre: "Martín", apellido: "Ruiz", email: "martin@demo.com", telefono: null, rol: "MIEMBRO", fecha_alta: "2026-10-02T12:00:00.000Z" },
];

const CHOFERES: Chofer[] = [
  {
    id_conductor: 4,
    id_usuario: 12,
    nombre: "Carlos",
    apellido: "Gómez",
    telefono: "+5491189350006",
    fecha_alta: "2026-10-03T12:00:00.000Z",
    metodo_cobro: "CALCULO_PLATAFORMA",
    vehiculos: [
      { id_vehiculo: 1, patente: "AB123CD", marca: "Ford", modelo: "Transit", anio: 2022, color: "Blanco", tipo_vehiculo: "FURGON", condiciones: ["FRAGIL"] },
    ],
  },
];

const INVITACIONES: InvitacionPendiente[] = [];

const LUGARES: Lugar[] = [
  { id_lugar: 40, id_organizacion: 1, nombre: "Depósito Corrientes", direccion: "Av. Corrientes 1234, CABA", lat: -34.6037, lng: -58.3816, activo: true, creado_en: "2026-10-05T12:00:00.000Z", actualizado_en: "2026-10-05T12:00:00.000Z" },
  { id_lugar: 41, id_organizacion: 1, nombre: "Cliente Recoleta", direccion: "Av. Alvear 1800, CABA", lat: -34.5895, lng: -58.3974, activo: true, creado_en: "2026-10-05T12:00:00.000Z", actualizado_en: "2026-10-05T12:00:00.000Z" },
];

const SERIES: Serie[] = [];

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
    descripcion: null,
    precio_estimado: 18500,
    precio_real: estado === "FINALIZADO" ? 19200 : null,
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
    organizacion: { id_organizacion: 1, nombre: ORG.nombre, cuit: ORG.cuit },
    creador: { id_usuario: 1, nombre: "Joaquín", apellido: "Test" },
    conductor: conChofer
      ? { id_conductor: chofer.id_conductor, id_usuario: chofer.id_usuario, nombre: chofer.nombre, apellido: chofer.apellido, telefono: chofer.telefono }
      : null,
    vehiculo: null,
    historial_estados: [{ id_historial: id * 100, id_viaje: id, estado: "ASIGNADO", fecha: hace(24), id_usuario: 1, origen: "CLIENTE" }],
    condiciones_requeridas: [],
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
  if (v.vehiculo === null && v.id_vehiculo) {
    const veh = CHOFERES[0].vehiculos[0];
    v.vehiculo = { id_vehiculo: veh.id_vehiculo, patente: veh.patente, marca: veh.marca, modelo: veh.modelo, anio: veh.anio, color: veh.color, tipo_vehiculo: veh.tipo_vehiculo };
  }
  if (v.estado !== "ASIGNADO") {
    v.historial_estados.push({ id_historial: v.id_viaje * 100 + 1, id_viaje: v.id_viaje, estado: v.estado, fecha: hace(2), id_usuario: null, origen: "SISTEMA" });
  }
}

const GRUPOS: Record<string, ViajePyme["estado"][]> = {
  activos: ["ASIGNADO", "CONFIRMADO", "CARGANDO", "EN_RUTA", "DESCARGANDO"],
  en_curso: ["CARGANDO", "EN_RUTA", "DESCARGANDO"],
  historial: ["FINALIZADO", "CANCELADO", "RECHAZADO", "VENCIDO"],
};

const err = (m: string, status: number) => Object.assign(new Error(m), { status });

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
      organizacion: { id_organizacion: 1, nombre: ORG.nombre, estado: ORG.estado, rol: "MIEMBRO" },
    };
  }
  if (p === "/api/organizaciones/1" && method === "PUT") {
    Object.assign(ORG, body, { actualizado_en: new Date().toISOString() });
    return ORG;
  }
  if (p === "/api/organizaciones/1") return ORG;
  if (p === "/api/organizaciones/1/miembros") return MIEMBROS;
  const rol = p.match(/^\/api\/organizaciones\/1\/miembros\/(\d+)\/rol$/);
  if (rol && method === "PUT") {
    const m = MIEMBROS.find((x) => x.id_usuario === Number(rol[1]));
    const nuevo = (body as { rol: Miembro["rol"] }).rol;
    if (!m) throw Object.assign(new Error("Miembro no encontrado"), { status: 404 });
    if (m.rol === "RESPONSABLE" && nuevo === "MIEMBRO" && MIEMBROS.filter((x) => x.rol === "RESPONSABLE").length === 1) {
      throw Object.assign(
        new Error("La PyME tiene que tener al menos un responsable activo: promove a otro miembro antes"),
        { status: 409 }
      );
    }
    m.rol = nuevo;
    return { mensaje: "Rol actualizado", id_usuario: m.id_usuario, rol: nuevo };
  }
  const baja = p.match(/^\/api\/organizaciones\/1\/miembros\/(\d+)$/);
  if (baja && method === "DELETE") {
    const i = MIEMBROS.findIndex((x) => x.id_usuario === Number(baja[1]));
    if (i < 0) throw Object.assign(new Error("Miembro no encontrado"), { status: 404 });
    if (MIEMBROS[i].rol === "RESPONSABLE" && MIEMBROS.filter((x) => x.rol === "RESPONSABLE").length === 1) {
      throw Object.assign(
        new Error("La PyME tiene que tener al menos un responsable activo: promove a otro miembro antes"),
        { status: 409 }
      );
    }
    const [m] = MIEMBROS.splice(i, 1);
    return { mensaje: "Miembro eliminado", id_usuario: m.id_usuario };
  }
  if (p === "/api/organizaciones/1/salir" && method === "POST") {
    return { mensaje: "Saliste de la PyME", id_organizacion: 1 };
  }
  const revocar = p.match(/^\/api\/organizaciones\/1\/invitaciones\/(\d+)$/);
  if (revocar && method === "DELETE") {
    const i = INVITACIONES.findIndex((x) => x.id_invitacion === Number(revocar[1]));
    if (i >= 0) INVITACIONES.splice(i, 1);
    return { mensaje: "Invitacion revocada", id_invitacion: Number(revocar[1]) };
  }
  if (p === "/api/organizaciones/1/invitaciones" && method === "GET") return INVITACIONES;
  if (p === "/api/organizaciones/1/invitaciones" && method === "POST") {
    const tipo = (body as { tipo: "MIEMBRO" | "CHOFER" }).tipo;
    const id = 100 + INVITACIONES.length;
    INVITACIONES.push({
      id_invitacion: id,
      tipo,
      fecha_creacion: new Date().toISOString(),
      fecha_vencimiento: new Date(Date.now() + 72 * 3600 * 1000).toISOString(),
      creada_por: { id_usuario: 1, nombre: "Joaquín", apellido: "Test" },
    });
    return {
      id_invitacion: id,
      tipo,
      codigo: "GZ32F-JNQSR",
      fecha_creacion: new Date().toISOString(),
      fecha_vencimiento: new Date(Date.now() + 72 * 3600 * 1000).toISOString(),
    };
  }
  const desv = p.match(/^\/api\/organizaciones\/1\/choferes\/(\d+)$/);
  if (desv && method === "DELETE") {
    const i = CHOFERES.findIndex((c) => c.id_conductor === Number(desv[1]));
    if (i < 0) throw Object.assign(new Error("Chofer no encontrado"), { status: 404 });
    CHOFERES.splice(i, 1);
    const series_borradas = SERIES.filter((x) => x.id_conductor === Number(desv[1]) && x.estado === "ACTIVA").map((x) => {
      x.estado = "BORRADA";
      return x.id_serie;
    });
    return { mensaje: "Chofer desvinculado", id_conductor: Number(desv[1]), viajes_cancelados: [], series_borradas };
  }
  if (p === "/api/organizaciones/1/choferes") return CHOFERES;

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
      condiciones_requeridas: b.condiciones_requeridas, descripcion: b.descripcion ?? null,
      estado: "ACTIVA", fecha_baja: null, creado_en: new Date().toISOString(), actualizado_en: new Date().toISOString(),
    };
    SERIES.push(serie);
    const viajes = programadas.map((fp) => {
      const id = 500 + VIAJES.length + 1;
      const v = viajeBase(id, "ASIGNADO", 0, {
        id_conductor: ch.id_conductor,
        conductor: { id_conductor: ch.id_conductor, id_usuario: ch.id_usuario, nombre: ch.nombre, apellido: ch.apellido, telefono: ch.telefono },
        fecha_programada: fp,
        descripcion: b.descripcion ?? null,
        condiciones_requeridas: b.condiciones_requeridas,
        paradas: paradasDelBody(id, fp, b.paradas),
        id_serie,
      });
      v.estimado = tiemposViaje(v.paradas);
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
    const id = 500 + VIAJES.length + 1;
    const v = viajeBase(id, "ASIGNADO", 0, {
      id_conductor: ch.id_conductor,
      conductor: { id_conductor: ch.id_conductor, id_usuario: ch.id_usuario, nombre: ch.nombre, apellido: ch.apellido, telefono: ch.telefono },
      fecha_programada: b.fecha_programada,
      descripcion: b.descripcion ?? null,
      condiciones_requeridas: b.condiciones_requeridas,
      paradas: paradasDelBody(id, b.fecha_programada, b.paradas),
    });
    v.estimado = tiemposViaje(v.paradas);
    VIAJES.push(v);
    return v;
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
      if (b.fecha_programada) v.fecha_programada = b.fecha_programada;
      if (b.descripcion !== undefined) v.descripcion = b.descripcion;
      if (b.condiciones_requeridas) v.condiciones_requeridas = b.condiciones_requeridas;
      if (b.paradas || b.fecha_programada) {
        const actuales: ParadaNueva[] = v.paradas.map((x) =>
          x.id_lugar ? { id_lugar: x.id_lugar } : { lat: x.latitud, lng: x.longitud, direccion: x.direccion ?? undefined }
        );
        v.paradas = paradasDelBody(v.id_viaje, v.fecha_programada, b.paradas ?? actuales);
        v.estimado = tiemposViaje(v.paradas);
      }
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
      return {
        precio_acumulado: 2100,
        desglose: {
          precio_por_tiempo: 2100, precio_por_distancia: null, tiempo_horas: 0.6, distancia_km: 6.2,
          tiempo_capital: 0.6, distancia_provincia: null, fraccion_caba: 1, tarifa_hora: 3500, tarifa_km: null, es_hora_pico: false,
        },
      };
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
    return VIAJES.filter((v) => (grupo ? G[grupo]?.includes(v.estado) : true)).sort(
      (a, b) => new Date(a.fecha_programada).getTime() - new Date(b.fecha_programada).getTime()
    );
  }
  const vc = p.match(/^\/api\/choferes\/viajes\/(\d+)(\/\w+)?$/);
  if (vc) {
    const v = VIAJES.find((x) => x.id_viaje === Number(vc[1]));
    if (!v) throw err("Viaje no encontrado", 404);
    const sub = vc[2];
    const hist = (estado: ViajePyme["estado"]) =>
      v.historial_estados.push({ id_historial: Date.now(), id_viaje: v.id_viaje, estado, fecha: new Date().toISOString(), id_usuario: 12, origen: "CONDUCTOR" });
    if (!sub) return v;
    if (sub === "/confirmar") {
      if (v.estado !== "ASIGNADO") throw err(`No se puede confirmar un viaje en estado ${v.estado}`, 400);
      const idv = (body as { id_vehiculo: number }).id_vehiculo;
      const veh = CHOFERES[0].vehiculos.find((x) => x.id_vehiculo === idv);
      if (!veh) throw err("El vehiculo no es tuyo", 400);
      const falta = v.condiciones_requeridas.filter((c) => !veh.condiciones.includes(c));
      if (falta.length) throw err(`El vehiculo no cumple las condiciones del viaje: ${falta.join(", ")}`, 400);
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

export function esRutaPymeMock(path: string): boolean {
  return /^\/api\/(organizaciones|invitaciones|choferes)(\/|\?|$)/.test(path);
}

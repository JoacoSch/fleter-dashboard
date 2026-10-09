import type {
  Chofer,
  EdicionViajePyme,
  NuevoViajePyme,
  InvitacionPendiente,
  Miembro,
  Organizacion,
  ViajePyme,
} from "./types-pyme";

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

const hace = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

function viajeBase(id: number, estado: ViajePyme["estado"], horas: number, extra: Partial<ViajePyme> = {}): ViajePyme {
  const chofer = CHOFERES[0];
  const conChofer = estado !== "RECHAZADO";
  return {
    id_viaje: id,
    id_organizacion: 1,
    id_conductor: chofer.id_conductor,
    id_vehiculo: ["CONFIRMADO", "CARGANDO", "EN_RUTA", "DESCARGANDO", "FINALIZADO"].includes(estado) ? chofer.vehiculos[0].id_vehiculo : null,
    estado,
    zona: "CABA",
    fecha_programada: hace(-horas),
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
    paradas: [
      { id_parada: id * 10 + 1, id_viaje: id, orden: 1, direccion: "Av. Corrientes 1234, CABA", latitud: -34.6037, longitud: -58.3816, estado: "PENDIENTE", fecha_entrega: null },
      { id_parada: id * 10 + 2, id_viaje: id, orden: 2, direccion: "Av. Warnes 1840, CABA", latitud: -34.5895, longitud: -58.3974, estado: "PENDIENTE", fecha_entrega: null },
    ],
    organizacion: { id_organizacion: 1, nombre: ORG.nombre, cuit: ORG.cuit },
    creador: { id_usuario: 1, nombre: "Joaquín", apellido: "Test" },
    conductor: conChofer
      ? { id_conductor: chofer.id_conductor, id_usuario: chofer.id_usuario, nombre: chofer.nombre, apellido: chofer.apellido, telefono: chofer.telefono }
      : null,
    vehiculo: null,
    historial_estados: [{ id_historial: id * 100, id_viaje: id, estado: "ASIGNADO", fecha: hace(24), id_usuario: 1, origen: "CLIENTE" }],
    condiciones_requeridas: [],
    duracion_estimada: 45,
    duracion_real: estado === "FINALIZADO" ? 52 : null,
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
    return { mensaje: "Chofer desvinculado", id_conductor: Number(desv[1]), viajes_cancelados: [] };
  }
  if (p === "/api/organizaciones/1/choferes") return CHOFERES;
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
      paradas: b.paradas.map((x, i) => ({
        id_parada: id * 10 + i + 1, id_viaje: id, orden: i + 1, direccion: x.direccion ?? null,
        latitud: x.lat, longitud: x.lng, estado: "PENDIENTE" as const, fecha_entrega: null,
      })),
    });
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
      if (b.paradas) {
        v.paradas = b.paradas.map((x, i) => ({
          id_parada: v.id_viaje * 10 + i + 1, id_viaje: v.id_viaje, orden: i + 1, direccion: x.direccion ?? null,
          latitud: x.lat, longitud: x.lng, estado: "PENDIENTE" as const, fecha_entrega: null,
        }));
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
  if (p === "/api/choferes/viajes") return VIAJES;
  return undefined;
}

export function esRutaPymeMock(path: string): boolean {
  return /^\/api\/(organizaciones|invitaciones|choferes)(\/|\?|$)/.test(path);
}

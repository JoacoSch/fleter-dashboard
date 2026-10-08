import type {
  Chofer,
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

const VIAJES: ViajePyme[] = [];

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
  if (p === "/api/organizaciones/1/viajes") return VIAJES;
  if (p === "/api/choferes/mis-organizaciones") {
    return [{ id_organizacion: 1, nombre: ORG.nombre, fecha_alta: "2026-10-03T12:00:00.000Z" }];
  }
  if (p === "/api/choferes/viajes") return VIAJES;
  return undefined;
}

export function esRutaPymeMock(path: string): boolean {
  return /^\/api\/(organizaciones|invitaciones|choferes)(\/|\?|$)/.test(path);
}

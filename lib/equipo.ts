import { PERMISOS, type EntradaHistorial, type Permiso } from "./types-pyme";

/** Equipo: nombres de los permisos y helpers puros (testeados). */
export const NOMBRE: Record<Permiso, string> = {
  VER_VIAJES: "Ver viajes",
  GESTIONAR_VIAJES: "Gestionar viajes",
  ANALYTICS: "Analytics",
  CHOFERES: "Choferes",
};
/** Prender Gestionar prende Ver; apagar Ver apaga Gestionar. */
export function alternarPermiso(actuales: Permiso[], p: Permiso): Permiso[] {
  const s = new Set(actuales);
  if (s.has(p)) {
    s.delete(p);
    if (p === "VER_VIAJES") s.delete("GESTIONAR_VIAJES");
  } else {
    s.add(p);
    if (p === "GESTIONAR_VIAJES") s.add("VER_VIAJES");
  }
  return PERMISOS.filter((x) => s.has(x));
}

/** Texto de una entrada del historial. */
export function textoHistorial(h: EntradaHistorial): string {
  const quien = h.afectado ? h.afectado.nombre : "alguien";
  const completo = h.afectado ? `${h.afectado.nombre} ${h.afectado.apellido}` : "alguien";
  const antes = new Set(h.antes?.permisos ?? []);
  const despues = new Set(h.despues?.permisos ?? []);
  const dados = PERMISOS.filter((p) => despues.has(p) && !antes.has(p)).map((p) => `«${NOMBRE[p]}»`);
  const sacados = PERMISOS.filter((p) => antes.has(p) && !despues.has(p)).map((p) => `«${NOMBRE[p]}»`);
  const lista = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} y ${xs[xs.length - 1]}` : xs[0]);
  switch (h.accion) {
    case "CREAR":
      return `Creó la PyME`;
    case "INVITAR":
      return `Generó un código de invitación`;
    case "CANJE":
      return despues.size ? `Sumó a ${completo} con ${lista(PERMISOS.filter((p) => despues.has(p)).map((p) => `«${NOMBRE[p]}»`))}` : `Sumó a ${completo} sin permisos`;
    case "PERMISOS":
      if (dados.length && sacados.length) return `Le dio ${lista(dados)} y le sacó ${lista(sacados)} a ${quien}`;
      if (dados.length) return `Le dio ${lista(dados)} a ${quien}`;
      if (sacados.length) return `Le sacó ${lista(sacados)} a ${quien}`;
      return `Cambió los permisos de ${quien}`;
    case "SACAR":
      return `Sacó a ${completo} de la PyME`;
    case "IRSE":
      return `${completo} salió de la PyME`;
    case "TRANSFERIR":
      return `Le transfirió la PyME a ${completo}`;
    case "REASIGNAR_ADMIN":
      return `Fleter le pasó la PyME a ${completo}`;
    case "DUENO_PEREZOSO":
      return `${completo} quedó como dueño`;
    default:
      return "Cambio en el equipo";
  }
}


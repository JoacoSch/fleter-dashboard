import type { OrganizacionResumen, Permiso, Suscripcion } from "./types-pyme";
import { PERMISOS } from "./types-pyme";

/**
 * Quién es el usuario MOCK dentro de su PyME. Sirve para recorrer la web con y sin permisos sin
 * backend (lo comparten la sesión del server, `useAuth` y los mocks de `/api/organizaciones`).
 *
 * - `NEXT_PUBLIC_MOCK_PERMISOS` sin definir o `DUENO` → dueño, con los cuatro permisos.
 * - Una lista separada por comas (`VER_VIAJES,ANALYTICS`) → miembro con esos permisos; vacío
 *   (`NEXT_PUBLIC_MOCK_PERMISOS=`) → miembro sin permisos.
 * - `NEXT_PUBLIC_MOCK_SUSPENDIDA=true` → PyME suspendida (`puede_operar: false`).
 */
const crudo = process.env.NEXT_PUBLIC_MOCK_PERMISOS;

export const MOCK_ES_DUENO = crudo === undefined || crudo.trim().toUpperCase() === "DUENO";

const elegidos: Permiso[] = MOCK_ES_DUENO
  ? [...PERMISOS]
  : crudo!
      .split(",")
      .map((x) => x.trim().toUpperCase())
      .filter((x): x is Permiso => (PERMISOS as string[]).includes(x));

/** Efectivos, como el backend: `GESTIONAR_VIAJES` trae `VER_VIAJES`. */
export const MOCK_PERMISOS: Permiso[] = PERMISOS.filter(
  (p) => elegidos.includes(p) || (p === "VER_VIAJES" && elegidos.includes("GESTIONAR_VIAJES"))
);

export const MOCK_SUSPENDIDA = process.env.NEXT_PUBLIC_MOCK_SUSPENDIDA === "true";

export function suscripcionMock(): Suscripcion {
  const vence = new Date(Date.now() + 18 * 86400_000);
  return {
    estado: MOCK_SUSPENDIDA ? "SUSPENDIDA" : "TRIAL",
    vence_en: vence.toISOString(),
    dias_restantes: MOCK_SUSPENDIDA ? 0 : 18,
    en_gracia: false,
    gracia_hasta: new Date(vence.getTime() + 3 * 86400_000).toISOString(),
    aviso: MOCK_SUSPENDIDA,
    puede_operar: !MOCK_SUSPENDIDA,
    motivo_suspension: MOCK_SUSPENDIDA ? "VENCIMIENTO" : null,
    suspendida_en: MOCK_SUSPENDIDA ? new Date().toISOString() : null,
  };
}

export function orgResumenMock(): OrganizacionResumen {
  const suscripcion = suscripcionMock();
  return {
    id_organizacion: 1,
    nombre: "PyME Demo S.A.",
    estado: suscripcion.estado,
    rol: MOCK_ES_DUENO ? "RESPONSABLE" : "MIEMBRO",
    es_dueno: MOCK_ES_DUENO,
    mis_permisos: MOCK_PERMISOS,
    suscripcion,
  };
}

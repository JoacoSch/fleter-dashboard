import type { GrupoViajePyme } from "./types-pyme";

const API_URL = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

/**
 * Viajes de la PyME del usuario, para los Route Handlers (BFF). Sólo hace fetch:
 * resuelve la PyME con `/api/auth/me` y pide `/api/organizaciones/:id/viajes`.
 * Lanza si el usuario no tiene PyME o el backend falla.
 *
 * Si el browser ya manda la PyME (`idOrganizacion`), se saltea `/api/auth/me`:
 * es un ida y vuelta menos al backend en cada carga del Analytics y de
 * Facturación. No abre nada: el backend igual verifica con el token que el
 * usuario pertenezca a esa PyME (403 si no).
 */
export async function viajesDeMiPyme<T>(token: string, grupo?: GrupoViajePyme, idOrganizacion?: number | null): Promise<T[]> {
  const headers = { Authorization: `Bearer ${token}` };
  let id = idOrganizacion ?? null;
  if (id == null) {
    const meRes = await fetch(`${API_URL}/api/auth/me`, { headers, cache: "no-store" });
    if (!meRes.ok) throw new Error(`Backend error ${meRes.status}`);
    const me = (await meRes.json()) as { organizacion?: { id_organizacion: number } | null };
    id = me.organizacion?.id_organizacion ?? null;
  }
  if (id == null) throw new Error("El usuario no pertenece a una PyME");

  const res = await fetch(`${API_URL}/api/organizaciones/${id}/viajes${grupo ? `?grupo=${grupo}` : ""}`, {
    headers,
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Backend error ${res.status}`);
  return res.json();
}

/** `?org=` de la query, o `null` si no vino o no es un id válido. */
export function orgParam(params: URLSearchParams): number | null {
  const n = Number(params.get("org"));
  return Number.isInteger(n) && n > 0 ? n : null;
}

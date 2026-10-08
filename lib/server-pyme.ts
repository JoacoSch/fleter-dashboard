import type { GrupoViajePyme } from "./types-pyme";

const API_URL = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

/**
 * Viajes de la PyME del usuario, para los Route Handlers (BFF). Sólo hace fetch:
 * resuelve la PyME con `/api/auth/me` y pide `/api/organizaciones/:id/viajes`.
 * Lanza si el usuario no tiene PyME o el backend falla.
 */
export async function viajesDeMiPyme<T>(token: string, grupo?: GrupoViajePyme): Promise<T[]> {
  const headers = { Authorization: `Bearer ${token}` };
  const meRes = await fetch(`${API_URL}/api/auth/me`, { headers, cache: "no-store" });
  if (!meRes.ok) throw new Error(`Backend error ${meRes.status}`);
  const me = (await meRes.json()) as { organizacion?: { id_organizacion: number } | null };
  const id = me.organizacion?.id_organizacion;
  if (id == null) throw new Error("El usuario no pertenece a una PyME");

  const res = await fetch(`${API_URL}/api/organizaciones/${id}/viajes${grupo ? `?grupo=${grupo}` : ""}`, {
    headers,
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Backend error ${res.status}`);
  return res.json();
}

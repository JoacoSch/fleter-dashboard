"use client";

import { useAuth } from "@/hooks/useAuth";

/** PyME activa del CLIENTE logueado (la sesión del server ya garantizó que existe). */
export function useOrganizacion() {
  const { profile, loading } = useAuth();
  const org = profile?.organizacion ?? null;
  return {
    loading,
    id: org?.id_organizacion ?? null,
    nombre: org?.nombre ?? "",
    rol: org?.rol ?? null,
    esResponsable: org?.rol === "RESPONSABLE",
  };
}

"use client";

import { useAuth } from "@/hooks/useAuth";
import { useSesionServidor } from "@/hooks/useSesionServidor";

/**
 * PyME activa del CLIENTE logueado (la sesión del server ya garantizó que existe).
 *
 * Mientras el perfil del cliente no llegó, usa el que resolvió el layout en el
 * servidor: así las páginas empiezan a pedir sus datos en el primer render en
 * vez de esperar a Firebase + `/api/auth/me`. Cuando llega el del cliente (o se
 * refresca tras un cambio), manda ése.
 */
export function useOrganizacion() {
  const { profile, loading } = useAuth();
  const servidor = useSesionServidor();
  const org = profile?.organizacion ?? servidor?.organizacion ?? null;
  return {
    loading: servidor?.organizacion ? false : loading,
    id: org?.id_organizacion ?? null,
    nombre: org?.nombre ?? "",
    rol: org?.rol ?? null,
    esResponsable: org?.rol === "RESPONSABLE",
  };
}

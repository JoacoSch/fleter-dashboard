"use client";

import { useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useSesionServidor } from "@/hooks/useSesionServidor";
import { PERMISOS, type Permiso } from "@/lib/types-pyme";

/**
 * PyME activa del CLIENTE logueado (la sesión del server ya garantizó que existe).
 *
 * Mientras el perfil del cliente no llegó, usa el que resolvió el layout en el
 * servidor: así las páginas empiezan a pedir sus datos en el primer render en
 * vez de esperar a Firebase + `/api/auth/me`. Cuando llega el del cliente (o se
 * refresca tras un cambio), manda ése.
 *
 * Permisos (contrato → "Dueño y permisos"): `es_dueno` y `mis_permisos` sólo deciden qué se
 * **muestra**; el backend responde 403 igual. Si un back viejo no manda `mis_permisos`, todo queda
 * permitido (se comporta como antes de los permisos).
 */
export function useOrganizacion() {
  const { profile, loading } = useAuth();
  const servidor = useSesionServidor();
  const org = profile?.organizacion ?? servidor?.organizacion ?? null;

  const esDueno = org?.es_dueno ?? org?.rol === "RESPONSABLE";
  const permisos: Permiso[] = esDueno ? PERMISOS : org?.mis_permisos ?? PERMISOS;
  const clave = permisos.join(",");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const puede = useCallback((p: Permiso) => permisos.includes(p), [clave]);

  return {
    loading: servidor?.organizacion ? false : loading,
    id: org?.id_organizacion ?? null,
    nombre: org?.nombre ?? "",
    rol: org?.rol ?? null,
    /** @deprecated usar `esDueno`: `rol` es derivado. */
    esResponsable: esDueno,
    esDueno,
    permisos,
    puede,
    suscripcion: org?.suscripcion ?? null,
    /** PyME SUSPENDIDA: ve todo, pero no puede asignar, editar, crear series ni lugares. */
    suspendida: org?.suscripcion?.puede_operar === false,
  };
}

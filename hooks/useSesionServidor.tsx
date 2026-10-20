"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { SessionUser } from "@/lib/auth-server";

/**
 * La sesión que el layout ya resolvió en el servidor (`requireRole` /
 * `requirePyme`), disponible para las páginas desde el primer render.
 *
 * Existe por velocidad: sin esto cada página esperaba a que el cliente
 * restaurara Firebase, guardara la cookie y volviera a pedir `/api/auth/me`
 * (el mismo dato que el servidor ya tenía) antes de empezar a pedir lo suyo.
 */
const SesionServidorContext = createContext<SessionUser | null>(null);

export function SesionServidorProvider({ user, children }: { user: SessionUser; children: ReactNode }) {
  return <SesionServidorContext.Provider value={user}>{children}</SesionServidorContext.Provider>;
}

export function useSesionServidor(): SessionUser | null {
  return useContext(SesionServidorContext);
}

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import CanjearCodigo from "@/components/conductor/CanjearCodigo";
import { useAuth } from "@/hooks/useAuth";

/**
 * Home del chofer. Sin PyMEs vinculadas no tiene nada que hacer salvo canjear un
 * código; con PyMEs, entra directo a sus viajes. (El marketplace de "Viajes
 * disponibles" quedó en `/conductor/disponibles`, dormido: ver `lib/flags.ts`.)
 */
export default function ConductorHome() {
  const router = useRouter();
  const { profile, loading, refreshProfile } = useAuth();
  const tienePymes = (profile?.organizaciones?.length ?? 0) > 0;

  useEffect(() => {
    if (!loading && tienePymes) router.replace("/conductor/mis-viajes");
  }, [loading, tienePymes, router]);

  if (loading || tienePymes) return <div className="card skeleton" style={{ maxWidth: 480, height: 200 }} />;

  // Una sola tarea (canjear el código): columna angosta y centrada.
  return (
    <div className="page-narrow">
      <div className="section-header">
        <div>
          <h2>Bienvenido</h2>
          <p>Todavía no estás vinculado a ninguna PyME. Pedile un código y canjealo para empezar a recibir viajes.</p>
        </div>
      </div>
      <CanjearCodigo
        onListo={async () => {
          await refreshProfile();
          router.replace("/conductor/mis-viajes");
        }}
      />
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Aviso from "@/components/Aviso";
import AsignarViaje from "@/components/asignar/AsignarViaje";
import { useOrganizacion } from "@/hooks/useOrganizacion";
import { apiPyme } from "@/lib/api-pyme";
import type { ViajePyme } from "@/lib/types-pyme";

/** Editar un viaje ASIGNADO o CONFIRMADO. Si estaba CONFIRMADO vuelve a ASIGNADO y el chofer reconfirma. */
export default function EditarViajePage() {
  const idViaje = Number(useParams().id);
  const { id: orgId, loading, puede, suspendida } = useOrganizacion();
  const [viaje, setViaje] = useState<ViajePyme | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (orgId == null) return;
    apiPyme
      .viaje(orgId, idViaje)
      .then(setViaje)
      .catch((e) => setError(e instanceof Error ? e.message : "Error al cargar el viaje"));
  }, [orgId, idViaje]);

  const volver = (
    <Link href={`/viajes/${idViaje}`} className="fl-btn fl-btn--texto">
      ← Volver al viaje
    </Link>
  );

  if (!loading && !puede("GESTIONAR_VIAJES")) {
    return (
      <div className="fl fl-pagina">
        {volver}
        <Aviso>No tenés permiso para editar viajes.</Aviso>
      </div>
    );
  }
  if (error) {
    return (
      <div className="fl fl-pagina">
        {volver}
        <Aviso>{error}</Aviso>
      </div>
    );
  }
  if (!viaje || orgId == null) {
    return (
      <div className="fl fl-pantalla as">
        <div className="as__izq">
          <span className="fl-esq" style={{ height: 40, width: 260 }} />
          <span className="fl-esq" style={{ height: 52, borderRadius: 999 }} />
          <span className="fl-esq" style={{ height: 380, borderRadius: 24 }} />
        </div>
        <div className="as__mapa" />
      </div>
    );
  }
  if (viaje.estado !== "ASIGNADO" && viaje.estado !== "CONFIRMADO") {
    return (
      <div className="fl fl-pagina">
        {volver}
        <Aviso>Este viaje ya no se puede editar: está {viaje.estado.toLowerCase().replace(/_/g, " ")}.</Aviso>
      </div>
    );
  }
  return <AsignarViaje modo="editar" orgId={orgId} viaje={viaje} suspendida={suspendida} />;
}

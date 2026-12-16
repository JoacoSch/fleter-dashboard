"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AsignarViaje from "@/components/asignar/AsignarViaje";
import { useOrganizacion } from "@/hooks/useOrganizacion";
import { apiPyme } from "@/lib/api-pyme";

/** Asignar un viaje a un chofer de la PyME. */
export default function AsignarViajePage() {
  const { id, loading, puede, suspendida } = useOrganizacion();
  /** `null` mientras se carga: el valor inicial del interruptor "Factura A" sale de la PyME. */
  const [facturaA, setFacturaA] = useState<boolean | null>(null);

  useEffect(() => {
    if (id == null) return;
    apiPyme
      .organizacion(id)
      .then((o) => setFacturaA(o.factura_a_por_defecto ?? false))
      .catch(() => setFacturaA(false));
  }, [id]);

  if (!loading && !puede("GESTIONAR_VIAJES")) {
    return (
      <div className="fl fl-pagina">
        <div className="fl-sin-permiso">
          <h1 className="fl-titulo">Asignar un viaje</h1>
          <p className="fl-sub">
            No tenés permiso para asignar viajes. Pedíselo al dueño de la PyME desde <Link href="/equipo">Equipo</Link>.
          </p>
        </div>
      </div>
    );
  }
  if (id == null || facturaA === null) {
    return (
      <div className="fl fl-pantalla as">
        <div className="as__izq">
          <h1 className="fl-titulo as__titulo">Asignar un viaje</h1>
          <span className="fl-esq" style={{ height: 52, borderRadius: 999 }} />
          <span className="fl-esq" style={{ height: 380, borderRadius: 24 }} />
        </div>
        <div className="as__mapa" />
      </div>
    );
  }
  return <AsignarViaje modo="crear" orgId={id} facturaAPorDefecto={facturaA} suspendida={suspendida} />;
}

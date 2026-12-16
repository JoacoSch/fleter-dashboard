"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ProgramarSerie from "@/components/asignar/ProgramarSerie";
import { useOrganizacion } from "@/hooks/useOrganizacion";
import { apiPyme } from "@/lib/api-pyme";

/** Programar una serie: un recorrido que se repite, con los viajes de los próximos 30 días. */
export default function NuevaSeriePage() {
  const { id, loading, puede, suspendida } = useOrganizacion();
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
          <h1 className="fl-titulo">Programar una serie</h1>
          <p className="fl-sub">
            No tenés permiso para programar series. Pedíselo al dueño de la PyME desde <Link href="/equipo">Equipo</Link>.
          </p>
        </div>
      </div>
    );
  }
  if (id == null || facturaA === null) {
    return (
      <div className="fl fl-pantalla as">
        <div className="as__izq">
          <h1 className="fl-titulo as__titulo">Programar una serie</h1>
          <span className="fl-esq" style={{ height: 420, borderRadius: 24 }} />
        </div>
        <div className="as__mapa" />
      </div>
    );
  }
  return <ProgramarSerie orgId={id} facturaAPorDefecto={facturaA} suspendida={suspendida} />;
}

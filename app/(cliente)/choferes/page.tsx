"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Truck } from "lucide-react";
import { useOrganizacion } from "@/hooks/useOrganizacion";
import { apiPyme } from "@/lib/api-pyme";
import { fmtDate } from "@/lib/utils";
import type { Chofer } from "@/lib/types-pyme";

export default function ChoferesPage() {
  const { id, loading: cargandoPerfil } = useOrganizacion();
  const [choferes, setChoferes] = useState<Chofer[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    if (id == null) return;
    try {
      setChoferes(await apiPyme.choferes(id));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudieron cargar los choferes");
    }
  }, [id]);

  useEffect(() => {
    if (id == null) return;
    apiPyme
      .choferes(id)
      .then(setChoferes)
      .catch((e) => setError(e instanceof Error ? e.message : "No se pudieron cargar los choferes"));
  }, [id]);

  async function desvincular(c: Chofer) {
    if (id == null) return;
    const ok = window.confirm(
      `¿Desvincular a ${c.nombre} ${c.apellido}? Se cancelan sus viajes pendientes y en curso en esta PyME, y se borran sus series activas.`
    );
    if (!ok) return;
    setAviso(null);
    try {
      const r = await apiPyme.desvincularChofer(id, c.id_conductor);
      const n = r.viajes_cancelados.length;
      const ns = r.series_borradas?.length ?? 0;
      setAviso(
        (n === 0
          ? "Chofer desvinculado. No tenía viajes para cancelar."
          : `Chofer desvinculado. Se ${n === 1 ? "canceló 1 viaje" : `cancelaron ${n} viajes`} (#${r.viajes_cancelados.join(", #")}).`) +
          (ns > 0 ? ` Se ${ns === 1 ? "borró la serie" : "borraron las series"} #${r.series_borradas!.join(", #")}.` : "")
      );
      await cargar();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo desvincular al chofer");
    }
  }

  return (
    <div className="page-wide">
      <div className="section-header section-header--top">
        <div>
          <h2>Choferes</h2>
          <p>Los choferes vinculados a tu PyME y sus vehículos.</p>
        </div>
        <Link href="/equipo" className="btn btn--primary">Invitar un chofer</Link>
      </div>

      {error && <div className="error-banner mb-18">{error}</div>}
      {aviso && <p className="note mb-18">{aviso}</p>}

      {(cargandoPerfil || (!choferes && !error)) && (
        <div className="card perfil-stack">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 56 }} />
          ))}
        </div>
      )}

      {choferes && choferes.length === 0 && (
        <div className="empty-state empty-state--solid">
          <div className="empty-state__icon"><Truck size={22} /></div>
          <p className="empty-state__title">Todavía no tenés choferes</p>
          <p className="empty-state__text">
            Generá un código de invitación y pasáselo a tu chofer: se suma desde la app con ese código.
          </p>
          <Link href="/equipo" className="btn btn--primary">Generar un código</Link>
        </div>
      )}

      <div className="perfil-stack">
        {choferes?.map((c) => (
          <div key={c.id_conductor} className="card">
            <div className="card-head">
              <div>
                <p className="card-title">{c.nombre} {c.apellido}</p>
                <p className="card-sub">
                  {c.telefono ?? "Sin teléfono"} · vinculado el {fmtDate(c.fecha_alta)}
                </p>
              </div>
              <button type="button" className="btn btn--sm btn--danger" onClick={() => desvincular(c)}>
                Desvincular
              </button>
            </div>
            {c.vehiculos.length === 0 ? (
              <p className="empty empty--inline">Todavía no cargó vehículos.</p>
            ) : (
              <div className="admin-table" style={{ marginTop: 12 }}>
                {c.vehiculos.map((v) => (
                  <div key={v.id_vehiculo} className="admin-table__row" style={{ gridTemplateColumns: "0.8fr 1.6fr 1fr 1.4fr" }}>
                    <span className="admin-table__strong">{v.patente}</span>
                    <span>{v.marca} {v.modelo} {v.anio}</span>
                    <span className="admin-table__muted">{v.tipo_vehiculo}</span>
                    <span className="admin-table__muted">{v.condiciones.length ? v.condiciones.join(", ") : "Sin condiciones"}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

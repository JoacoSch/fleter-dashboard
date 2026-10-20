"use client";

import { useCallback, useEffect, useState } from "react";
import CanjearCodigo from "@/components/conductor/CanjearCodigo";
import { useAuth } from "@/hooks/useAuth";
import { apiPyme } from "@/lib/api-pyme";
import { fmtDate } from "@/lib/utils";
import type { OrganizacionDeChofer } from "@/lib/types-pyme";
import Aviso from "@/components/Aviso";

export default function MisPymesPage() {
  const { refreshProfile } = useAuth();
  const [pymes, setPymes] = useState<OrganizacionDeChofer[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    try {
      setPymes(await apiPyme.misOrganizacionesChofer());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudieron cargar tus PyMEs");
    }
  }, []);

  useEffect(() => {
    apiPyme
      .misOrganizacionesChofer()
      .then(setPymes)
      .catch((e) => setError(e instanceof Error ? e.message : "No se pudieron cargar tus PyMEs"));
  }, []);

  async function desvincular(p: OrganizacionDeChofer) {
    if (!window.confirm(`¿Desvincularte de ${p.nombre}? Se cancelan tus viajes pendientes y en curso con esa PyME, y sus series dejan de asignarte viajes.`)) return;
    setAviso(null);
    try {
      const r = await apiPyme.desvincularmeDe(p.id_organizacion);
      const n = r.viajes_cancelados.length;
      const ns = r.series_borradas?.length ?? 0;
      setAviso(
        `Te desvinculaste de ${p.nombre}.` +
          (n > 0 ? ` Se ${n === 1 ? "canceló 1 viaje" : `cancelaron ${n} viajes`}.` : "") +
          (ns > 0 ? ` Se ${ns === 1 ? "borró 1 serie" : `borraron ${ns} series`}.` : "")
      );
      await Promise.all([cargar(), refreshProfile()]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo desvincular");
    }
  }

  return (
    <div className="page-wide">
      <div className="section-header">
        <div>
          <h2>Mis PyMEs</h2>
          <p>Las PyMEs para las que trabajás. Podés estar vinculado a más de una.</p>
        </div>
      </div>

      {error && <Aviso>{error}</Aviso>}
      {aviso && <p className="note mb-18">{aviso}</p>}

      {/* Lista y alta lado a lado: antes eran dos cajas de 560 y 480 px pegadas a la izquierda. */}
      <div className="perfil-cards">
        <div className="card">
          {!pymes && !error && <div className="skeleton" style={{ height: 48 }} />}
          {pymes?.length === 0 && <p className="empty empty--sm">No estás vinculado a ninguna PyME.</p>}
          {pymes && pymes.length > 0 && (
            <div className="admin-table">
              {pymes.map((p) => (
                <div key={p.id_organizacion} className="admin-table__row" style={{ gridTemplateColumns: "1.6fr 1.2fr 0.8fr" }}>
                  <span className="admin-table__strong">{p.nombre}</span>
                  <span className="admin-table__muted">Desde el {fmtDate(p.fecha_alta)}</span>
                  <span className="cluster cluster--end">
                    <button type="button" className="btn btn--sm btn--danger" onClick={() => desvincular(p)}>
                      Desvincularme
                    </button>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <CanjearCodigo
          onListo={async (nombre) => {
            setAviso(`Te vinculaste a ${nombre}.`);
            await Promise.all([cargar(), refreshProfile()]);
          }}
        />
      </div>
    </div>
  );
}

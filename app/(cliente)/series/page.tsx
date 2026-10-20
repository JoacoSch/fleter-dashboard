"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Repeat } from "lucide-react";
import { useOrganizacion } from "@/hooks/useOrganizacion";
import { useSocket } from "@/hooks/useSocket";
import { apiPyme } from "@/lib/api-pyme";
import { ESTADO_LABEL } from "@/lib/estados";
import { ESTADO_SERIE_LABEL, describirRecurrencia, fmtFechaCorta } from "@/lib/series";
import type { EstadoViaje } from "@/lib/types-admin";
import type { EstadoSerie, Serie } from "@/lib/types-pyme";
import Aviso from "@/components/Aviso";

const FILTROS: { value: EstadoSerie | ""; label: string }[] = [
  { value: "ACTIVA", label: "Activas" },
  { value: "", label: "Todas" },
];

/** Series de viajes de la PyME (Paso 4), las más nuevas primero. */
export default function SeriesPage() {
  const { id, loading: cargandoPerfil } = useOrganizacion();
  const { socket } = useSocket();
  const [filtro, setFiltro] = useState<EstadoSerie | "">("ACTIVA");
  const [series, setSeries] = useState<Serie[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id == null) return;
    apiPyme
      .series(id, filtro || undefined)
      .then((s) => {
        setSeries(s);
        setError(null);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "No se pudieron cargar las series"));
  }, [id, filtro]);

  // `serie:asignada` (alta) y `serie:cancelada` llegan a la sala de la PyME: se relee la lista.
  useEffect(() => {
    if (!socket || id == null) return;
    const refrescar = () => void apiPyme.series(id, filtro || undefined).then(setSeries).catch(() => {});
    socket.on("serie:asignada", refrescar);
    socket.on("serie:cancelada", refrescar);
    return () => {
      socket.off("serie:asignada", refrescar);
      socket.off("serie:cancelada", refrescar);
    };
  }, [socket, id, filtro]);

  return (
    <div className="page-wide">
      <div className="section-header section-header--top">
        <div>
          <h2>Series de viajes</h2>
          <p>Viajes que se repiten: se crean todos de una vez para los próximos 30 días.</p>
        </div>
        <Link href="/series/nueva" className="btn btn--primary">Programar una serie</Link>
      </div>

      <div className="tabs">
        {FILTROS.map((f) => (
          <button
            key={f.label}
            type="button"
            className={`tab${filtro === f.value ? " is-active" : ""}`}
            onClick={() => setFiltro(f.value)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && <Aviso>{error}</Aviso>}

      {(cargandoPerfil || (!series && !error)) && (
        <div className="card perfil-stack">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 56 }} />
          ))}
        </div>
      )}

      {series && series.length === 0 && (
        <div className="empty-state empty-state--solid">
          <div className="empty-state__icon"><Repeat size={22} /></div>
          <p className="empty-state__title">{filtro === "ACTIVA" ? "No tenés series activas" : "Todavía no programaste series"}</p>
          <p className="empty-state__text">
            Si un recorrido se repite (todos los días, algunos días o una vez por semana o por mes), programalo una vez y
            se le asignan todos los viajes a tu chofer.
          </p>
          <Link href="/series/nueva" className="btn btn--primary">Programar una serie</Link>
        </div>
      )}

      {series && series.length > 0 && (
        <div className="admin-table">
          <div className="admin-table__row admin-table__row--head" style={{ gridTemplateColumns: "0.5fr 1.6fr 1fr 0.9fr 1.4fr 0.7fr" }}>
            <span>Serie</span>
            <span>Se repite</span>
            <span>Chofer</span>
            <span>Ventana</span>
            <span>Viajes</span>
            <span>Estado</span>
          </div>
          {series.map((s) => {
            const porEstado = Object.entries(s.resumen_viajes?.por_estado ?? {}) as [EstadoViaje, number][];
            return (
              <Link
                key={s.id_serie}
                href={`/series/${s.id_serie}`}
                className="admin-table__row admin-table__row--link"
                style={{ gridTemplateColumns: "0.5fr 1.6fr 1fr 0.9fr 1.4fr 0.7fr" }}
              >
                <span className="admin-table__strong">#{s.id_serie}</span>
                <span>{describirRecurrencia(s)}</span>
                <span className="admin-table__muted">{s.conductor ? `${s.conductor.nombre} ${s.conductor.apellido}` : "—"}</span>
                <span className="admin-table__muted">{fmtFechaCorta(s.fecha_desde)} al {fmtFechaCorta(s.fecha_hasta)}</span>
                <span className="admin-table__muted">
                  {s.resumen_viajes
                    ? `${s.resumen_viajes.total} · ${porEstado.map(([e, n]) => `${n} ${(ESTADO_LABEL[e] ?? e).toLowerCase()}`).join(", ")}`
                    : "—"}
                </span>
                <span><span className={`serie-estado serie-estado--${s.estado}`}>{ESTADO_SERIE_LABEL[s.estado]}</span></span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

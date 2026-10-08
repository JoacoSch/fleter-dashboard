"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { apiPyme } from "@/lib/api-pyme";
import { useOrganizacion } from "@/hooks/useOrganizacion";
import type { GrupoViajePyme, ViajePyme } from "@/lib/types-pyme";
import { usePeriodo } from "@/hooks/usePeriodo";
import PeriodoSelector from "@/components/PeriodoSelector";
import { formatARS, fmtDate, fmtTime, formatDuracion } from "@/lib/utils";
import { ESTADO_LABEL, esFinalizado } from "@/lib/estados";

type SortKey = "fecha" | "precio_real" | "duracion_real";
type FilterKey = "TODOS" | GrupoViajePyme;

const PAGE_SIZE = 7;

/** Los grupos son del backend (`?grupo=`): el filtro se hace en el servidor. */
const FILTER_CHIPS: { key: FilterKey; label: string }[] = [
  { key: "TODOS",     label: "Todos" },
  { key: "activos",   label: "Activos" },
  { key: "en_curso",  label: "En curso" },
  { key: "historial", label: "Historial" },
];

const COLS: { label: string; sortable?: SortKey }[] = [
  { label: "Fecha",    sortable: "fecha" },
  { label: "Ruta" },
  { label: "ID" },
  { label: "Zona" },
  { label: "Estado" },
  { label: "Duración", sortable: "duracion_real" },
  { label: "Precio",   sortable: "precio_real" },
  { label: "" },
  { label: "" },
];

function SortIcon({ col, sortKey, sortDir }: { col: SortKey; sortKey: SortKey; sortDir: "asc" | "desc" }) {
  const active = col === sortKey;
  return (
    <span className={`trip-row__sort-icon${active ? " trip-row__sort-icon--active" : ""}`}>
      {active ? (sortDir === "asc" ? "↑" : "↓") : "↕"}
    </span>
  );
}

export default function ViajesPage() {
  const router = useRouter();
  const { periodo } = usePeriodo();

  const { id: orgId } = useOrganizacion();
  const [rawViajes, setRawViajes] = useState<ViajePyme[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>("fecha");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterKey>("TODOS");
  const [intento, setIntento] = useState(0);

  // loading arranca en true; cambiar de grupo o reintentar lo vuelven a poner en
  // true desde el handler. setState solo en callbacks async, nunca sincrónico.
  useEffect(() => {
    if (orgId == null) return;
    apiPyme
      .viajes(orgId, filter === "TODOS" ? undefined : { grupo: filter })
      .then(setRawViajes)
      .catch((e) => setError(e instanceof Error ? e.message : "Error al cargar los viajes"))
      .finally(() => setLoading(false));
  }, [orgId, filter, intento]);

  function cambiarFiltro(key: FilterKey) {
    if (key === filter) return;
    setLoading(true);
    setError(null);
    setFilter(key);
  }

  // Reset a la primera página cuando cambia el período/orden/filtro/búsqueda.
  // Patrón de React "adjusting state during render" en vez de un useEffect.
  const resetKey = JSON.stringify(periodo) + `|${sortKey}|${sortDir}|${filter}|${search}`;
  const [prevResetKey, setPrevResetKey] = useState(resetKey);
  if (resetKey !== prevResetKey) {
    setPrevResetKey(resetKey);
    setPage(1);
  }

  const filtered = useMemo(() => {
    let items = rawViajes;
    if (periodo.mode !== "todo") {
      items = items.filter((v) => {
        const d = new Date(v.fecha_programada);
        return d >= periodo.desde && d <= periodo.hasta;
      });
    }
    if (search) {
      const q = search.toLowerCase();
      items = items.filter((v) => {
        const origen = v.paradas.find((p) => p.orden === 1)?.direccion ?? "";
        const destino = v.paradas.reduce((max, p) => (p.orden > max.orden ? p : max), v.paradas[0])?.direccion ?? "";
        const chofer = v.conductor ? `${v.conductor.nombre} ${v.conductor.apellido}`.toLowerCase() : "";
        return (
          chofer.includes(q) ||
          origen.toLowerCase().includes(q) ||
          destino.toLowerCase().includes(q) ||
          `vj-${v.id_viaje}`.includes(q.replace("vj-", "").replace("vj", ""))
        );
      });
    }
    return items;
  }, [rawViajes, periodo, search]);

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      let va: number | null = null, vb: number | null = null;
      if (sortKey === "fecha") {
        va = new Date(a.fecha_programada).getTime();
        vb = new Date(b.fecha_programada).getTime();
      } else if (sortKey === "precio_real") {
        va = a.precio_real ?? a.precio_estimado ?? null;
        vb = b.precio_real ?? b.precio_estimado ?? null;
      } else if (sortKey === "duracion_real") {
        va = a.duracion_real ?? null;
        vb = b.duracion_real ?? null;
      }
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      return sortDir === "asc" ? va - vb : vb - va;
    });
  }, [filtered, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const pageItems = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function handleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("desc"); }
  }

  return (
    <div>
      <div className="section-header">
        <div>
          <h2>Viajes</h2>
          <p>
            {!loading && !error
              ? `${filtered.length} ${filtered.length === 1 ? "viaje" : "viajes"} en el período`
              : "Los viajes de tu PyME, de todos los miembros."}
          </p>
        </div>
      </div>

      <div className="mb-12">
        <PeriodoSelector conTodo />
      </div>

      {/* Toolbar: search + filter chips */}
      <div className="toolbar">
        <div className="search-input">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            placeholder="Buscar por dirección, chofer o ID de viaje…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {FILTER_CHIPS.map((c) => (
          <button
            key={c.key}
            className={`chip${filter === c.key ? " is-active" : ""}`}
            onClick={() => cambiarFiltro(c.key)}
            type="button"
          >
            {c.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="error-banner error-banner--row">
          <span>{error}</span>
          <button className="btn" onClick={() => { setLoading(true); setError(null); setIntento((n) => n + 1); }} type="button">Reintentar</button>
        </div>
      )}

      <div className="trips-table">
        {/* Header */}
        <div className="trip-row trip-row--header">
          {COLS.map((col, i) => (
            <div
              key={i}
              className={`trip-row__header-cell${col.sortable ? " trip-row__header-cell--sortable" : ""}`}
              onClick={col.sortable ? () => handleSort(col.sortable!) : undefined}
            >
              {col.label}
              {col.sortable && <SortIcon col={col.sortable} sortKey={sortKey} sortDir={sortDir} />}
            </div>
          ))}
        </div>

        {/* Loading */}
        {loading && Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="skeleton-row">
            {Array.from({ length: 9 }).map((_, j) => <div key={j} className="skeleton-cell" />)}
          </div>
        ))}

        {/* Empty */}
        {!loading && !error && filtered.length === 0 && (
          <div className="trips-empty">Sin viajes que coincidan con los filtros.</div>
        )}

        {/* Rows */}
        {!loading && pageItems.map((v) => {
          const origen = v.paradas.find((p) => p.orden === 1)?.direccion ?? "—";
          const destino = v.paradas.reduce((max, p) => (p.orden > max.orden ? p : max), v.paradas[0])?.direccion ?? "—";
          const isoStr = v.fecha_programada;
          const estadoLabel = ESTADO_LABEL[v.estado] ?? v.estado;
          const chofer = v.conductor ? `${v.conductor.nombre} ${v.conductor.apellido}` : "Sin chofer";

          return (
            <div key={v.id_viaje} className="trip-row" onClick={() => router.push(`/viajes/${v.id_viaje}`)}>
              <div>
                <div className="trip-row__date">{fmtDate(isoStr)}<small>{fmtTime(isoStr)}</small></div>
              </div>
              <div className="trip-row__route">
                <div className="trip-row__route-origin">{origen}</div>
                <div className="trip-row__route-dest">{destino}</div>
                <div className="trip-row__route-dest">{chofer}</div>
              </div>
              <div className="trip-row__id">VJ-{v.id_viaje}</div>
              <span className={`zone-tag ${v.zona}`}>{v.zona}</span>
              <span className="trip-row__estado">
                <span className={`status ${v.estado}`}>{estadoLabel}</span>
                {v.vencido && <span className="badge-vencido">Vencido</span>}
              </span>
              <span className={`trip-row__dur${v.duracion_real ? "" : " trip-row__dur--null"}`}>
                {formatDuracion(v.duracion_real)}
              </span>
              <span className={`trip-row__price${v.precio_real == null ? " trip-row__price--null" : ""}`}>
                {v.precio_real != null ? formatARS(v.precio_real) : esFinalizado(v.estado) || v.precio_estimado == null ? "—" : formatARS(v.precio_estimado)}
              </span>
              <span />
              <span className="trip-row__chevron">›</span>
            </div>
          );
        })}
      </div>

      {/* Paginación */}
      {!loading && totalPages > 1 && (
        <div className="pagination">
          <button
            className="pagination__page"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            type="button"
          >
            ←
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              className={`pagination__page${n === page ? " is-active" : ""}`}
              onClick={() => setPage(n)}
              type="button"
            >
              {n}
            </button>
          ))}
          <button
            className="pagination__page"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            type="button"
          >
            →
          </button>
        </div>
      )}
    </div>
  );
}

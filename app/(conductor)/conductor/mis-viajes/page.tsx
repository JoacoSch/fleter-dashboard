"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarClock, History, Radio, BellRing } from "lucide-react";
import { apiPyme } from "@/lib/api-pyme";
import { useSocket } from "@/hooks/useSocket";
import { esEnCurso } from "@/lib/estados";
import TripCard, { type TripCardViaje } from "@/components/conductor/TripCard";
import type { ViajePyme } from "@/lib/types-pyme";
import Aviso from "@/components/Aviso";

type Tab = "por_confirmar" | "confirmados" | "en_curso" | "historial";

const TABS: { key: Tab; label: string; Icon: typeof Radio }[] = [
  { key: "por_confirmar", label: "Por confirmar", Icon: BellRing },
  { key: "confirmados", label: "Confirmados", Icon: CalendarClock },
  { key: "en_curso", label: "En curso", Icon: Radio },
  { key: "historial", label: "Historial", Icon: History },
];

const VACIO: Record<Tab, { titulo: string; texto: string }> = {
  por_confirmar: { titulo: "Nada por confirmar", texto: "Cuando una PyME te asigne un viaje, aparece acá para que lo confirmes con tu vehículo o lo rechaces." },
  confirmados: { titulo: "No tenés viajes confirmados", texto: "Los viajes que confirmes quedan acá hasta que los inicies desde la app, en el origen." },
  en_curso: { titulo: "Nada en curso", texto: "Cuando inicies un viaje desde la app lo vas a ver acá." },
  historial: { titulo: "Todavía no hiciste viajes", texto: "Los viajes finalizados, cancelados, rechazados y vencidos quedan guardados acá." },
};

/** El detalle de la PyME trae direcciones nulables; la tarjeta las espera completas. */
function aCard(v: ViajePyme): TripCardViaje {
  return {
    id_viaje: v.id_viaje,
    zona: v.zona as TripCardViaje["zona"],
    // El chofer ya no recibe precios (Precio v2): vienen `undefined` y la tarjeta no muestra nada.
    precio_estimado: v.precio_estimado ?? null,
    precio_real: v.precio_real ?? null,
    fecha_programada: v.fecha_programada,
    estado: v.estado,
    descripcion: v.descripcion,
    paradas: v.paradas.map((p) => ({ ...p, direccion: p.direccion ?? "Sin dirección" })),
    organizacion: v.organizacion,
  };
}

export default function MisViajesPage() {
  const [viajes, setViajes] = useState<ViajePyme[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tabElegida, setTabElegida] = useState<Tab | null>(null);
  const { socket } = useSocket();

  useEffect(() => {
    apiPyme
      .viajesChofer()
      .then(setViajes)
      .catch((e) => setError(e instanceof Error ? e.message : "No se pudieron cargar los viajes"))
      .finally(() => setLoading(false));
  }, []);

  // El chofer recibe todo por su sala personal: ante cualquier cambio se relee la lista.
  useEffect(() => {
    if (!socket) return;
    const refrescar = () => void apiPyme.viajesChofer().then(setViajes).catch(() => {});
    // `serie:asignada` trae todos los viajes de una serie en un solo evento.
    // Tarea 5: el chofer también recibe `viaje:finalizado` (la PyME o el cierre automático lo cierran).
    const eventos = ["viaje:asignado", "serie:asignada", "viaje:desasignado", "viaje:editado", "viaje:cancelado", "viaje:vencido", "viaje:finalizado"];
    for (const ev of eventos) socket.on(ev, refrescar);
    return () => {
      for (const ev of eventos) socket.off(ev, refrescar);
    };
  }, [socket]);

  const grupos = useMemo(() => {
    const porFecha = (a: ViajePyme, b: ViajePyme) => new Date(a.fecha_programada).getTime() - new Date(b.fecha_programada).getTime();
    return {
      por_confirmar: viajes.filter((v) => v.estado === "ASIGNADO").sort(porFecha),
      confirmados: viajes.filter((v) => v.estado === "CONFIRMADO").sort(porFecha),
      en_curso: viajes.filter((v) => esEnCurso(v.estado)).sort(porFecha),
      historial: viajes
        .filter((v) => ["FINALIZADO", "CANCELADO", "RECHAZADO", "VENCIDO"].includes(v.estado))
        .sort((a, b) => porFecha(b, a)),
    };
  }, [viajes]);

  // Por defecto: lo que pide acción; si no hay, lo que está pasando; si no, lo que viene.
  const tab: Tab =
    tabElegida ??
    (grupos.por_confirmar.length > 0 ? "por_confirmar" : grupos.en_curso.length > 0 ? "en_curso" : "confirmados");
  const lista = grupos[tab];

  return (
    <div className="page-wide">
      <div className="section-header">
        <div>
          <h2>Mis viajes</h2>
          <p>Los viajes que te asignan las PyMEs: confirmalos con tu vehículo y seguí el recorrido</p>
        </div>
      </div>

      <div className="tabs" role="tablist">
        {TABS.map(({ key, label, Icon }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={`tab${tab === key ? " is-active" : ""}`}
            onClick={() => setTabElegida(key)}
          >
            <Icon size={15} /> {label}
            {!loading && <span className="tab__count">{grupos[key].length}</span>}
          </button>
        ))}
      </div>

      {error && <Aviso>{error}</Aviso>}

      <div className="trip-cards">
        {loading && Array.from({ length: 2 }).map((_, i) => <div key={i} className="trip-card skeleton" />)}

        {!loading && !error && lista.length === 0 && (
          <div className="empty-state">
            <p className="empty-state__title">{VACIO[tab].titulo}</p>
            <p className="empty-state__text">{VACIO[tab].texto}</p>
          </div>
        )}

        {!loading &&
          lista.map((v) => (
            <TripCard
              key={v.id_viaje}
              viaje={aCard(v)}
              href={`/conductor/viajes/${v.id_viaje}`}
              ruta={null}
              duracionEstimada={v.duracion_estimada}
              calcularKm={tab !== "historial"}
              mostrarEstado
            />
          ))}
      </div>
    </div>
  );
}

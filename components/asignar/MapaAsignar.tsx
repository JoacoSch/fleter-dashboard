"use client";

import MapaRuta, { type LugarMapa, type ParadaMapa } from "@/components/MapaRuta";
import type { ParadaForm } from "@/components/ParadasEditor";
import { horaAR, textoHoras } from "@/lib/asignar";
import type { EstimacionPrecio, Lugar } from "@/lib/types-pyme";

/** Columna derecha de asignar y de la serie: mapa real, pista arriba y Sale / Llega / Duración abajo. */
export default function MapaAsignar({
  paradas,
  lugares,
  estimado,
  enRecorrido,
  onLugar,
}: {
  paradas: ParadaForm[];
  lugares: Lugar[] | null;
  estimado: EstimacionPrecio["estimado"] | null | undefined;
  /** El paso Recorrido está abierto: la pista invita a elegir. */
  enRecorrido: boolean;
  onLugar: (id: number) => void;
}) {
  const paradasMapa: ParadaMapa[] = paradas
    .filter((p) => p.lat != null && p.lng != null)
    .map((p, i) => ({ orden: i + 1, direccion: p.direccion, latitud: p.lat, longitud: p.lng, etiqueta: p.nombreLugar ?? p.direccion }));
  const lugaresMapa: LugarMapa[] = (lugares ?? []).map((l) => ({ id: l.id_lugar, nombre: l.nombre, lat: l.lat, lng: l.lng }));
  const est = estimado;
  return (
    <div className="as__mapa">
      <MapaRuta paradas={paradasMapa} textoVacio="" lugares={lugaresMapa} onLugar={onLugar} encuadrarLugares />
      <span className="as-pista">
        {est?.distancia_km != null
          ? `${Math.round(est.distancia_km)} km por calle · ${textoHoras(est.total_horas)}`
          : enRecorrido
            ? "Elegí el origen en la lista o tocá uno de tus lugares"
            : paradasMapa.length >= 2
              ? "Calculando el recorrido…"
              : "Tus lugares guardados"}
      </span>
      {est?.inicio_estimado && est.fin_estimado && (
        <div className="as-horario fl-imprime">
          <div>
            <span className="fl-etiqueta">Sale</span>
            <strong>{horaAR(est.inicio_estimado)}</strong>
          </div>
          <span className="as-horario__linea" aria-hidden="true" />
          <div>
            <span className="fl-etiqueta">Llega</span>
            <strong className="is-naranja">{horaAR(est.fin_estimado)}</strong>
          </div>
          <div className="as-horario__dur">
            <span className="fl-etiqueta">Duración</span>
            <strong>
              {textoHoras(est.total_horas)}
              {est.distancia_km != null ? ` · ${Math.round(est.distancia_km)} km` : ""}
            </strong>
          </div>
        </div>
      )}
    </div>
  );
}

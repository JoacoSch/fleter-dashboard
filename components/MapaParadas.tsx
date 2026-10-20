"use client";

import { useMemo } from "react";
import MapaRuta, { type ParadaMapa } from "@/components/MapaRuta";
import type { ParadaForm } from "@/components/ParadasEditor";

/**
 * Mapa del recorrido mientras se carga un viaje o una serie. Dibuja sólo las
 * paradas que ya tienen ubicación confirmada (elegidas de las sugerencias o de
 * los lugares guardados), así que va armándose a medida que se completa.
 */
export default function MapaParadas({ paradas }: { paradas: ParadaForm[] }) {
  // Clave estable: el padre re-renderiza en cada tecla y el mapa no tiene por qué enterarse.
  const clave = paradas.map((p) => `${p.lat},${p.lng}`).join("|");
  const puntos = useMemo<ParadaMapa[]>(
    () =>
      paradas
        .filter((p) => p.lat != null && p.lng != null)
        .map((p, i) => ({ orden: i + 1, direccion: p.direccion, latitud: p.lat, longitud: p.lng })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [clave],
  );

  return (
    <div className="form-con-mapa__mapa">
      <MapaRuta paradas={puntos} textoVacio="Elegí origen y destino para ver el recorrido" />
    </div>
  );
}

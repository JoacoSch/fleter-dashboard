/**
 * Ruta de manejo entre paradas con la **Routes API** de Google
 * (`google.maps.routes.Route.computeRoutes`).
 *
 * Reemplaza a `DirectionsService`: Directions API quedó como "legacy" y no se
 * puede habilitar en proyectos de Google Cloud nuevos (las keys de Fleter del
 * 26-11 sólo tienen Routes API). La key necesita **Maps JavaScript API** y
 * **Routes API**.
 */

export type PuntoRuta = string | google.maps.LatLngLiteral;

export interface RutaGoogle {
  /** Recorrido completo para dibujar. */
  path: google.maps.LatLngLiteral[];
  metros: number;
  segundos: number | null;
  /**
   * Una posición por parada (inicio de cada tramo + fin del último). Sirve
   * cuando las paradas vienen sólo con dirección de texto y no hay dónde poner
   * los pines. Vacío si Google no devolvió los tramos.
   */
  posParadas: google.maps.LatLngLiteral[];
}

const aLiteral = (p: { lat: number; lng: number }): google.maps.LatLngLiteral => ({ lat: p.lat, lng: p.lng });

export async function pedirRuta(
  routesLib: google.maps.RoutesLibrary,
  puntos: PuntoRuta[],
): Promise<RutaGoogle | null> {
  if (puntos.length < 2) return null;
  const { routes } = await routesLib.Route.computeRoutes({
    origin: puntos[0],
    destination: puntos[puntos.length - 1],
    intermediates: puntos.slice(1, -1).map((location) => ({ location })),
    travelMode: "DRIVING",
    fields: ["path", "distanceMeters", "durationMillis", "legs"],
  });
  const r = routes?.[0];
  if (!r) return null;

  const legs = r.legs ?? [];
  const posParadas: google.maps.LatLngLiteral[] = [];
  if (legs.length && legs.every((l) => l.startLocation) && legs[legs.length - 1].endLocation) {
    legs.forEach((l) => posParadas.push(aLiteral(l.startLocation!)));
    posParadas.push(aLiteral(legs[legs.length - 1].endLocation!));
  }

  return {
    path: (r.path ?? []).map(aLiteral),
    metros: r.distanceMeters ?? legs.reduce((acc, l) => acc + (l.distanceMeters ?? 0), 0),
    segundos: r.durationMillis != null ? r.durationMillis / 1000 : null,
    posParadas,
  };
}

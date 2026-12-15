"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Map, useMap, useMapsLibrary } from "@vis.gl/react-google-maps";

export interface ParadaMapa {
  orden: number;
  direccion: string;
  latitud?: number | null;
  longitud?: number | null;
  estado?: string;
  /** Nombre del lugar guardado, al lado del pin (pantallas nuevas de la PyME). */
  etiqueta?: string;
}

/** Un lugar guardado que no está en el recorrido: pin hueco con su nombre (se puede tocar). */
export interface LugarMapa {
  id: number;
  nombre: string;
  lat: number;
  lng: number;
}

export interface PosicionMapa {
  lat: number;
  lng: number;
}

/** De dónde salió la línea dibujada. Se muestra para no hacer pasar una recta por un recorrido. */
export type FuenteRuta = "backend" | "directions" | "recta" | "sin-datos";

type LatLng = google.maps.LatLngLiteral;

interface Props {
  paradas: ParadaMapa[];
  /** Ruta del backend, `[lng, lat]` (ver "Formato de ruta" en el contrato). */
  ruta?: [number, number][] | null;
  ultimaPos?: PosicionMapa | null;
  seguirConductor?: boolean;
  /** Km del recorrido dibujado. `null` si solo hay línea recta (no es un recorrido real). */
  onDistancia?: (km: number | null) => void;
  /** Texto cuando todavía no hay dos puntos para unir (p. ej. el formulario vacío). */
  textoVacio?: string;
  /** Lugares guardados que se muestran aparte del recorrido. */
  lugares?: LugarMapa[];
  onLugar?: (id: number) => void;
  /** Lugar a resaltar (al pasar el mouse por la lista). */
  resaltado?: number | null;
  /** Con lugares y sin recorrido, encuadrar todos los lugares. */
  encuadrarLugares?: boolean;
}

/**
 * Estilo del mapa: sin íconos de lugares (comercios, transporte, parques con
 * nombre…), calles en gris cálido y agua apagada, para que lo único que
 * resalte sea el recorrido. Sólo se aplica sin `mapId`: con un Map ID, Google
 * ignora `styles` y el estilo hay que hacerlo en la consola de Cloud.
 */
const ESTILO_MAPA: google.maps.MapTypeStyle[] = [
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "poi.park", elementType: "geometry", stylers: [{ visibility: "on" }, { color: "#E6EBDD" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  { featureType: "administrative.land_parcel", stylers: [{ visibility: "off" }] },
  { featureType: "landscape", elementType: "geometry", stylers: [{ color: "#F4F1EA" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#FFFFFF" }] },
  { featureType: "road", elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { featureType: "road.arterial", elementType: "geometry", stylers: [{ color: "#FBFAF6" }] },
  { featureType: "road.highway", elementType: "geometry.fill", stylers: [{ color: "#F1E6D6" }] },
  { featureType: "road.highway", elementType: "geometry.stroke", stylers: [{ color: "#E4D5C0" }] },
  { featureType: "road", elementType: "labels.text.fill", stylers: [{ color: "#8A8273" }] },
  { featureType: "road.local", elementType: "labels", stylers: [{ visibility: "simplified" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#D5E1E8" }] },
  { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#8FA3AE" }] },
  { featureType: "administrative", elementType: "labels.text.fill", stylers: [{ color: "#665F50" }] },
];

/**
 * Marcador con HTML propio. Reemplaza a `AdvancedMarker`, que exige `mapId` (y
 * con `mapId` no se pueden sacar los íconos de lugares por código). Se dibuja
 * centrado en la posición.
 */
function HtmlMarker({ position, children }: { position: LatLng; children: ReactNode }) {
  const map = useMap();
  const [contenedor] = useState(() => {
    const el = document.createElement("div");
    el.style.position = "absolute";
    el.style.transform = "translate(-50%, -50%)";
    return el;
  });

  useEffect(() => {
    if (!map) return;
    const overlay = new google.maps.OverlayView();
    overlay.onAdd = () => overlay.getPanes()?.overlayMouseTarget.appendChild(contenedor);
    overlay.draw = () => {
      const p = overlay.getProjection()?.fromLatLngToDivPixel(new google.maps.LatLng(position));
      if (!p) return;
      contenedor.style.left = `${p.x}px`;
      contenedor.style.top = `${p.y}px`;
    };
    overlay.onRemove = () => contenedor.remove();
    overlay.setMap(map);
    return () => overlay.setMap(null);
  }, [map, contenedor, position.lat, position.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  return createPortal(children, contenedor);
}

function tieneCoords(p: ParadaMapa): p is ParadaMapa & { latitud: number; longitud: number } {
  return p.latitud != null && p.longitud != null;
}

/**
 * Traza la ruta y la mide. Orden de preferencia:
 * 1. `ruta_planeada` del backend (es la que se usó para el precio).
 * 2. Google Directions con las paradas como waypoints. Hace falta porque el
 *    backend la devuelve `null` en viajes terminados y cuando Google falló al
 *    crear el viaje — antes el mapa caía directo a unir los puntos.
 * 3. Línea recta, marcada como aproximada y sin km.
 */
function RutaLayer({ paradas, ruta, onDistancia, onFuente, onPins }: {
  paradas: ParadaMapa[];
  ruta?: [number, number][] | null;
  onDistancia?: (km: number | null) => void;
  onFuente: (f: FuenteRuta) => void;
  onPins: (pins: { orden: number; pos: LatLng }[]) => void;
}) {
  const map = useMap();
  const mapsLib = useMapsLibrary("maps");
  const routesLib = useMapsLibrary("routes");
  const geometryLib = useMapsLibrary("geometry");
  /** Dos líneas: un borde blanco ancho abajo y el naranja arriba, para que se lea sobre cualquier calle. */
  const polyRef = useRef<google.maps.Polyline[]>([]);

  // Clave estable para no rehacer Directions en cada render del padre.
  const clave = useMemo(
    () => JSON.stringify({ p: paradas.map((p) => [p.orden, p.direccion, p.latitud, p.longitud]), r: ruta?.length ?? 0 }),
    [paradas, ruta],
  );

  useEffect(() => {
    if (!map || !mapsLib || !geometryLib) return;
    let cancelado = false;
    const ordenadas = [...paradas].sort((a, b) => a.orden - b.orden);

    function dibujar(path: LatLng[], fuente: FuenteRuta, km: number | null) {
      if (cancelado) return;
      polyRef.current.forEach((p) => p.setMap(null));
      polyRef.current =
        fuente === "recta"
          ? [
              new mapsLib!.Polyline({
                path,
                strokeOpacity: 0,
                icons: [{ icon: { path: "M 0,-1 0,1", strokeColor: "#E85D2A", strokeOpacity: 0.8, strokeWeight: 3, scale: 3 }, offset: "0", repeat: "14px" }],
                map,
              }),
            ]
          : [
              new mapsLib!.Polyline({ path, strokeColor: "#FFFFFF", strokeWeight: 9, strokeOpacity: 0.95, zIndex: 1, map }),
              new mapsLib!.Polyline({ path, strokeColor: "#E85D2A", strokeWeight: 5, strokeOpacity: 1, zIndex: 2, map }),
            ];
      const bounds = new google.maps.LatLngBounds();
      path.forEach((pt) => bounds.extend(pt));
      map!.fitBounds(bounds, 56);
      onFuente(fuente);
      onDistancia?.(km);
    }

    function recta() {
      const path = ordenadas.filter(tieneCoords).map((p) => ({ lat: p.latitud, lng: p.longitud }));
      if (path.length >= 2) dibujar(path, "recta", null);
      else if (!cancelado) { onFuente("sin-datos"); onDistancia?.(null); }
    }

    onPins(ordenadas.filter(tieneCoords).map((p) => ({ orden: p.orden, pos: { lat: p.latitud, lng: p.longitud } })));

    if (ruta && ruta.length >= 2) {
      const path = ruta.map(([lng, lat]) => ({ lat, lng }));
      const metros = geometryLib.spherical.computeLength(path.map((p) => new google.maps.LatLng(p)));
      dibujar(path, "backend", metros / 1000);
    } else if (routesLib && ordenadas.length >= 2) {
      // Directions acepta coordenadas o direcciones de texto: `mis-viajes-conductor`
      // no manda lat/lng, así que se cae a la dirección.
      const punto = (p: ParadaMapa): string | LatLng => (tieneCoords(p) ? { lat: p.latitud, lng: p.longitud } : p.direccion);
      new routesLib.DirectionsService()
        .route({
          origin: punto(ordenadas[0]),
          destination: punto(ordenadas[ordenadas.length - 1]),
          waypoints: ordenadas.slice(1, -1).map((p) => ({ location: punto(p), stopover: true })),
          travelMode: google.maps.TravelMode.DRIVING,
        })
        .then((res) => {
          const r = res.routes[0];
          if (!r) return recta();
          const metros = r.legs.reduce((acc, leg) => acc + (leg.distance?.value ?? 0), 0);
          // Si las paradas no traían coordenadas, los pines salen de los tramos.
          if (!ordenadas.some(tieneCoords)) {
            const pins = r.legs.map((leg, i) => ({ orden: ordenadas[i].orden, pos: leg.start_location.toJSON() }));
            const ultimo = r.legs[r.legs.length - 1];
            if (ultimo) pins.push({ orden: ordenadas[ordenadas.length - 1].orden, pos: ultimo.end_location.toJSON() });
            if (!cancelado) onPins(pins);
          }
          dibujar(r.overview_path.map((ll) => ll.toJSON()), "directions", metros / 1000);
        })
        .catch((err) => {
          // REQUEST_DENIED = la key no tiene habilitada Directions API. Se deja
          // en consola a propósito: esconderlo es lo que hizo que "el mapa une
          // puntos" pareciera un bug de dibujo.
          console.warn("[MapaRuta] Directions falló, se muestra línea recta:", err);
          recta();
        });
    } else if (ordenadas.length >= 2) {
      recta();
    } else {
      // Un solo punto (el formulario a medio cargar): se centra ahí.
      const unico = ordenadas.find(tieneCoords);
      if (unico) {
        map.panTo({ lat: unico.latitud, lng: unico.longitud });
        map.setZoom(14);
      }
      onFuente("sin-datos");
      onDistancia?.(null);
    }

    return () => {
      cancelado = true;
      polyRef.current.forEach((p) => p.setMap(null));
      polyRef.current = [];
    };
    // `clave` resume paradas y ruta; los callbacks del padre no deben redisparar Directions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, mapsLib, routesLib, geometryLib, clave]);

  return null;
}

function SeguirConductor({ pos }: { pos: PosicionMapa | null | undefined }) {
  const map = useMap();
  useEffect(() => {
    if (pos && map) map.panTo(pos);
  }, [pos, map]);
  return null;
}

/** Con lugares y sin recorrido: que entren todos. */
function Encuadre({ puntos }: { puntos: LatLng[] }) {
  const map = useMap();
  const clave = puntos.map((p) => `${p.lat},${p.lng}`).join("|");
  useEffect(() => {
    if (!map || puntos.length === 0) return;
    if (puntos.length === 1) {
      map.panTo(puntos[0]);
      map.setZoom(14);
      return;
    }
    const b = new google.maps.LatLngBounds();
    puntos.forEach((p) => b.extend(p));
    map.fitBounds(b, 72);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, clave]);
  return null;
}

export default function MapaRutaCanvas({
  paradas,
  ruta,
  ultimaPos,
  seguirConductor = false,
  onDistancia,
  textoVacio,
  lugares,
  onLugar,
  resaltado,
  encuadrarLugares,
}: Props) {
  const [fuente, setFuente] = useState<FuenteRuta | null>(null);
  const [pins, setPins] = useState<{ orden: number; pos: LatLng }[]>([]);

  const estadoPorOrden = useMemo(() => new globalThis.Map(paradas.map((p) => [p.orden, p.estado])), [paradas]);
  const etiquetaPorOrden = useMemo(
    () => new globalThis.Map(paradas.filter((p) => p.etiqueta !== undefined).map((p) => [p.orden, p.etiqueta as string])),
    [paradas],
  );
  const ultimoOrden = paradas.reduce((m, p) => Math.max(m, p.orden), 0);
  const primera = paradas.find(tieneCoords);
  const centro = ultimaPos ?? (primera ? { lat: primera.latitud!, lng: primera.longitud! } : { lat: -34.6037, lng: -58.3816 });

  return (
    <div className="mapa-ruta">
      <Map
        defaultCenter={centro}
        defaultZoom={12}
        styles={ESTILO_MAPA}
        clickableIcons={false}
        disableDefaultUI
        zoomControl
        gestureHandling="cooperative"
        className="mapa-fill"
      >
        <RutaLayer paradas={paradas} ruta={ruta} onDistancia={onDistancia} onFuente={setFuente} onPins={setPins} />
        {encuadrarLugares && paradas.filter(tieneCoords).length === 0 && lugares && (
          <Encuadre puntos={lugares.map((l) => ({ lat: l.lat, lng: l.lng }))} />
        )}
        {lugares
          ?.filter((l) => !paradas.some((p) => p.latitud === l.lat && p.longitud === l.lng))
          .map((l) => (
            <HtmlMarker key={`lugar-${l.id}`} position={{ lat: l.lat, lng: l.lng }}>
              <button
                type="button"
                className={`mapa-lugar${resaltado === l.id ? " is-resaltado" : ""}`}
                onClick={onLugar ? () => onLugar(l.id) : undefined}
                tabIndex={onLugar ? 0 : -1}
              >
                <span className="mapa-lugar__punto" />
                <span className="mapa-lugar__nombre">{l.nombre}</span>
              </button>
            </HtmlMarker>
          ))}
        {pins.map(({ orden, pos }) => {
          const done = estadoPorOrden.get(orden) === "ENTREGADO";
          const esFin = orden === ultimoOrden;
          const etiqueta = etiquetaPorOrden.get(orden);
          if (etiqueta !== undefined) {
            return (
              <HtmlMarker key={`${orden}-${pos.lat}-${pos.lng}`} position={pos}>
                <div className={`mapa-lugar is-parada${esFin && orden > 1 ? " is-fin" : orden === 1 ? " is-inicio" : ""}`}>
                  <span className="mapa-lugar__punto" />
                  <span className="mapa-lugar__nombre">{etiqueta}</span>
                </div>
              </HtmlMarker>
            );
          }
          return (
            <HtmlMarker key={`${orden}-${pos.lat}-${pos.lng}`} position={pos}>
              <div className={`mapa-pin mapa-pin--${done ? "done" : esFin ? "fin" : "pending"}`}>
                {done ? "✓" : orden}
              </div>
            </HtmlMarker>
          );
        })}
        {ultimaPos && (
          <HtmlMarker position={ultimaPos}>
            <div className="mapa-pin mapa-pin--conductor" />
          </HtmlMarker>
        )}
        {seguirConductor && <SeguirConductor pos={ultimaPos} />}
      </Map>
      {fuente === "recta" && (
        <span className="mapa-ruta__aviso">Recorrido aproximado: no se pudo calcular la ruta por calles</span>
      )}
      {fuente === "sin-datos" && textoVacio !== "" && (
        <span className="mapa-ruta__aviso">{textoVacio ?? "Este viaje no tiene ubicaciones para dibujar"}</span>
      )}
    </div>
  );
}

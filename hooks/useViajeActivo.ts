"use client";

import { useEffect, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { api } from "@/lib/api";
import { apiPyme } from "@/lib/api-pyme";
import type { TiemposParada, TiemposViaje, ViajePyme } from "@/lib/types-pyme";
import { getAuthToken } from "@/lib/firebase";
import { BASE_URL, MOCK } from "@/lib/config";

/** Umbrales (30 / 120 min por default) los define el backend al iniciar el viaje. */
export type Puntualidad = "A_TIEMPO" | "TARDE" | "MUY_TARDE";

/** Viaje de la PyME tal como lo devuelve `GET /api/organizaciones/:id/viajes/:idViaje`. */
export type ViajeDetalle = ViajePyme;

/**
 * Cómo se factura, según el contrato:
 * - `tiempo_horas` / `distancia_km` son los **totales medidos** por GPS.
 * - `tiempo_capital` / `distancia_provincia` son la parte de esos totales que
 *   **efectivamente se cobra** (`null` = no se cobra por ese concepto).
 * En `MIXTO` van prorrateados por `fraccion_caba`; mostrar los totales como si
 * fueran lo facturado infla el número.
 */
export interface DesgloseCosto {
  precio_por_tiempo: number | null;
  precio_por_distancia: number | null;
  tiempo_horas: number;
  distancia_km: number;
  tiempo_capital?: number | null;
  distancia_provincia?: number | null;
  /** Proporción de paradas dentro de CABA: `1` en CABA, `0` en PROVINCIA. */
  fraccion_caba?: number;
  tarifa_hora: number | null;
  tarifa_km: number | null;
  es_hora_pico: boolean;
}

export interface CostoAcumulado {
  precio_acumulado: number;
  desglose: DesgloseCosto | null;
}

export interface UbicacionUpdate {
  id_viaje?: number;
  lat: number;
  lng: number;
  timestamp: number;
  velocidad_kmh: number;
}

export interface EtaUpdate {
  id_viaje: number;
  proxima_parada_id: number;
  segundos_restantes: number;
  minutos_restantes: number;
}

export interface AlertaItem {
  id: string;
  tipo: "desvio" | "parada";
  mensaje: string;
  timestamp: number;
}

/** Payload de `viaje:iniciado`: el chofer arrancó en el origen (pasa a `CARGANDO`). */
export interface ViajeIniciadoPayload {
  id_viaje: number;
  fecha_inicio?: string;
}

/** Payload de `viaje:vencido`: la ventana de inicio cerró (pasa a `VENCIDO`). */
export interface ViajeVencidoPayload {
  id_viaje: number;
  estado: string;
  estado_anterior?: string;
  fecha_programada: string;
}

/** Payload de `viaje:cancelado`. `causa`: CHOFER | ORGANIZACION | ADMIN | DESVINCULACION. */
export interface ViajeCanceladoPayload {
  id_viaje: number;
  estado: "CANCELADO";
  estado_anterior?: string;
  causa?: string;
  motivo?: string | null;
}

export interface ViajeFinalizadoPayload {
  id_viaje: number;
  precio_real: number;
  /**
   * El contrato dice que las magnitudes facturadas también viajan acá, pero el
   * ejemplo del evento no las muestra: por eso son opcionales.
   */
  desglose: Omit<DesgloseCosto, "es_hora_pico">;
  remito_url: string;
  /** Paso 3: duración separada en manejo y peón, y los tiempos de cada parada. */
  estimado?: TiemposViaje | null;
  real?: TiemposViaje | null;
  paradas?: (TiemposParada & { id_parada: number; orden: number })[];
}

/**
 * Seguimiento de un viaje de la PyME. El CLIENTE entra solo a la sala
 * `organizacion:{id}` al conectarse: no hay `join:viaje`. Esa sala trae los
 * eventos de **todos** los viajes de la PyME, así que cada handler filtra por
 * `id_viaje`.
 */
export function useViajeActivo(id_viaje: number, orgId: number | null) {
  const [viaje, setViaje] = useState<ViajeDetalle | null>(null);
  const [costo, setCosto] = useState<CostoAcumulado | null>(null);
  const [estado, setEstado] = useState<string | null>(null);
  // En MOCK la posición inicial (Once) se deriva en el initializer; en modo
  // real arranca en null hasta que el socket envíe la primera ubicación.
  const [ultimaPos, setUltimaPos] = useState<UbicacionUpdate | null>(() =>
    MOCK ? { lat: -34.6087, lng: -58.4088, timestamp: Date.now(), velocidad_kmh: 45 } : null
  );
  const [ruta, setRuta] = useState<[number, number][] | null>(null);
  // En MOCK el ETA inicial (~31 min) se deriva en el initializer; en modo real
  // arranca en null hasta que el socket envíe el primer eta:actualizar.
  const [eta, setEta] = useState<EtaUpdate | null>(() =>
    MOCK
      ? { id_viaje, proxima_parada_id: 2, segundos_restantes: 31 * 60, minutos_restantes: 31 }
      : null
  );
  const [alertas, setAlertas] = useState<AlertaItem[]>([]);
  const [finalizado, setFinalizado] = useState<ViajeFinalizadoPayload | null>(null);
  const [cancelado, setCancelado] = useState<ViajeCanceladoPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Initial REST data (loading arranca en true desde el useState inicial).
  // `vencido` es la fuente de verdad: se lee del GET, el evento es best-effort.
  useEffect(() => {
    if (orgId == null) return;
    Promise.all([
      apiPyme.viaje(orgId, id_viaje),
      // El costo acumulado sólo existe en un viaje en curso: si falla no tumba la pantalla.
      api.get<CostoAcumulado>(`/api/organizaciones/${orgId}/viajes/${id_viaje}/costo-acumulado`).catch(() => null),
    ])
      .then(([v, c]) => {
        setViaje(v);
        setEstado(v.estado);
        setRuta(v.ruta_planeada ?? null);
        setCosto(c);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Error al cargar el viaje")
      )
      .finally(() => setLoading(false));
  }, [id_viaje, orgId]);

  // Socket
  useEffect(() => {
    if (MOCK) {
      // Simulate incremental cost updates
      let acc = 2100;
      const costInterval = setInterval(() => {
        acc += 60;
        setCosto((prev) =>
          prev
            ? {
                ...prev,
                precio_acumulado: acc,
                desglose: prev.desglose
                  ? { ...prev.desglose, distancia_km: prev.desglose.distancia_km + 0.6 }
                  : null,
              }
            : null
        );
      }, 5000);

      // Simulate chofer GPS movement: Once → Quilmes
      const p1 = { lat: -34.6087, lng: -58.4088 };
      const p2 = { lat: -34.7206, lng: -58.2535 };
      let step = 0;
      const steps = 30;
      // La posición inicial (p1) ya quedó seteada en el useState inicial.
      const gpsInterval = setInterval(() => {
        step = Math.min(step + 1, steps);
        const t = step / steps;
        setUltimaPos({
          lat: p1.lat + (p2.lat - p1.lat) * t,
          lng: p1.lng + (p2.lng - p1.lng) * t,
          timestamp: Date.now(),
          velocidad_kmh: 45,
        });
      }, 3000);

      // Simulate ETA countdown to next stop (~31 min → decreasing).
      // El valor inicial ya quedó seteado en el useState inicial.
      let segundos = 31 * 60;
      const etaInterval = setInterval(() => {
        segundos = Math.max(0, segundos - 30);
        setEta({
          id_viaje,
          proxima_parada_id: 2,
          segundos_restantes: segundos,
          minutos_restantes: Math.ceil(segundos / 60),
        });
      }, 5000);

      // Simulate a single route recalculation due to a detour
      const recalcTimeout = setTimeout(() => {
        setRuta([
          [-58.4088, -34.6087],
          [-58.3902, -34.6201],
          [-58.3502, -34.6402],
          [-58.3001, -34.6789],
          [-58.2535, -34.7206],
        ]);
        setAlertas((prev) => [
          {
            id: `recalculo-${Date.now()}`,
            tipo: "desvio",
            mensaje: "Ruta recalculada por desvío",
            timestamp: Date.now(),
          },
          ...prev,
        ]);
      }, 12000);

      return () => {
        clearInterval(costInterval);
        clearInterval(gpsInterval);
        clearInterval(etaInterval);
        clearTimeout(recalcTimeout);
      };
    }

    if (orgId == null) return;

    let socket: Socket;
    let cancelled = false;

    /** Los eventos de la sala traen `id_viaje`: descarta los de otros viajes de la PyME. */
    const mio = (d: { id_viaje?: number }) => d.id_viaje === undefined || d.id_viaje === id_viaje;

    async function refetch() {
      try {
        const v = await apiPyme.viaje(orgId!, id_viaje);
        if (cancelled) return;
        setViaje(v);
        setEstado(v.estado);
        setRuta(v.ruta_planeada ?? null);
      } catch {
        // best-effort: queda lo que ya se mostraba
      }
    }

    async function connect() {
      try {
        const token = await getAuthToken();
        if (cancelled) return;

        socket = io(BASE_URL, {
          auth: { token: token ? `Bearer ${token}` : "" },
          transports: ["websocket", "polling"],
        });

        // Al reconectar se pudieron perder eventos (p. ej. `viaje:vencido`): se vuelve a leer.
        socket.on("connect", () => void refetch());

        socket.on("mapa:actualizar", (data: UbicacionUpdate) => {
          if (mio(data)) setUltimaPos(data);
        });

        socket.on("costo:actualizar", (data: CostoAcumulado & { id_viaje?: number }) => {
          if (mio(data)) setCosto(data);
        });

        socket.on("eta:actualizar", (data: EtaUpdate) => {
          if (mio(data)) setEta(data);
        });

        socket.on(
          "ruta:recalculada",
          (data: { id_viaje: number; nueva_ruta: [number, number][]; proxima_parada_id: number; motivo: string }) => {
            if (!mio(data)) return;
            setRuta(data.nueva_ruta);
            setAlertas((prev) => [
              {
                id: `recalculo-${Date.now()}`,
                tipo: "desvio",
                mensaje: "Ruta recalculada por desvío",
                timestamp: Date.now(),
              },
              ...prev,
            ]);
          }
        );

        socket.on(
          "alerta:desvio",
          (data: { id_viaje: number; distancia_metros: number; mensaje: string }) => {
            if (!mio(data)) return;
            setAlertas((prev) => [
              { id: `desvio-${Date.now()}`, tipo: "desvio", mensaje: data.mensaje, timestamp: Date.now() },
              ...prev,
            ]);
          }
        );

        socket.on(
          "alerta:parada",
          (data: { id_viaje: number; minutos_detenido: number; mensaje: string }) => {
            if (!mio(data)) return;
            setAlertas((prev) => [
              { id: `parada-${Date.now()}`, tipo: "parada", mensaje: data.mensaje, timestamp: Date.now() },
              ...prev,
            ]);
          }
        );

        // El chofer inicia en el origen: no existe EN_CAMINO_A_ORIGEN, pasa directo a CARGANDO.
        socket.on("viaje:iniciado", (data: ViajeIniciadoPayload) => {
          if (!mio(data)) return;
          setEstado("CARGANDO");
          setViaje((prev) =>
            prev ? { ...prev, estado: "CARGANDO", fecha_inicio: data.fecha_inicio ?? prev.fecha_inicio, vencido: false } : prev
          );
        });

        // Best-effort: si la pestaña estaba cerrada el evento se pierde; el flag
        // `vencido` del GET es la fuente de verdad.
        socket.on("viaje:vencido", (data: ViajeVencidoPayload) => {
          if (!mio(data)) return;
          setEstado("VENCIDO");
          setViaje((prev) => (prev ? { ...prev, estado: "VENCIDO", vencido: true } : prev));
        });

        socket.on("viaje:cancelado", (data: ViajeCanceladoPayload) => {
          if (!mio(data)) return;
          setEstado("CANCELADO");
          setCancelado(data);
          setViaje((prev) => (prev ? { ...prev, estado: "CANCELADO" } : prev));
        });

        socket.on(
          "viaje:estado_cambiado",
          (data: { id_viaje?: number; estado_anterior: string; estado_nuevo: string; id_parada?: number }) => {
            if (!mio(data)) return;
            setEstado(data.estado_nuevo);
            // Paso 3: llegar a una parada o salir de ella (`id_parada`) cambia sus tiempos: se relee.
            if (data.id_parada != null) void refetch();
          }
        );

        // Cambios de asignación / edición: el payload es parcial, se relee el viaje.
        for (const ev of ["viaje:asignado", "viaje:desasignado", "viaje:editado", "viaje:confirmado", "viaje:rechazado"]) {
          socket.on(ev, (data: { id_viaje?: number }) => {
            if (mio(data)) void refetch();
          });
        }

        socket.on("viaje:finalizado", (data: ViajeFinalizadoPayload) => {
          if (!mio(data)) return;
          setFinalizado(data);
          setEstado("FINALIZADO");
        });
      } catch {
        // socket failure is non-fatal — REST data still displays
      }
    }

    connect();

    return () => {
      cancelled = true;
      socket?.disconnect();
    };
  }, [id_viaje, orgId]);

  return { viaje, costo, estado, ultimaPos, ruta, eta, alertas, finalizado, cancelado, loading, error };
}

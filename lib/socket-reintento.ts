import type { Socket } from "socket.io-client";
import { getAuthToken } from "./firebase";

/**
 * Reintento ante `connect_error` (contrato → "Socket.io — handshake"). Un rechazo del middleware
 * del servidor **no reconecta solo**, así que se reintenta a mano:
 * - `RATE_LIMIT` → esperar `err.data.retryAfter` segundos (+ algo de azar) y reconectar.
 * - `Token invalido` / `Token no proporcionado` → refrescar el ID token, ponerlo en `socket.auth` y
 *   reintentar con backoff.
 * - `Usuario no registrado` → no reintentar.
 * - Cualquier otro (`Error interno`, red) → backoff exponencial de 1 s hasta ~30 s.
 *
 * Devuelve una función que corta los reintentos pendientes (llamarla al desmontar).
 */
export function reintentarSocket(socket: Socket): () => void {
  let intento = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let cortado = false;

  const backoff = () => Math.min(30_000, 1000 * 2 ** intento) + Math.random() * 500;

  function programar(ms: number, antes?: () => Promise<void>) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(async () => {
      if (cortado) return;
      intento++;
      try {
        await antes?.();
      } catch {
        // si no se pudo refrescar el token, se reintenta igual con el que había
      }
      if (!cortado && !socket.connected) socket.connect();
    }, ms);
  }

  socket.on("connect", () => {
    intento = 0;
  });

  socket.on("connect_error", (err: Error & { data?: { retryAfter?: number } }) => {
    // Los errores de transporte los reintenta socket.io solo; los del middleware dejan el socket inactivo.
    if (socket.active) return;
    const msg = err.message ?? "";
    if (msg === "Usuario no registrado") return;
    if (msg === "RATE_LIMIT") {
      programar((err.data?.retryAfter ?? 30) * 1000 + Math.random() * 2000);
      return;
    }
    if (msg === "Token invalido" || msg === "Token no proporcionado") {
      programar(backoff(), async () => {
        const token = await getAuthToken(true);
        socket.auth = { token: token ? `Bearer ${token}` : "" };
      });
      return;
    }
    programar(backoff());
  });

  return () => {
    cortado = true;
    if (timer) clearTimeout(timer);
  };
}

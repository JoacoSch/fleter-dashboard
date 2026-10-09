import { ApiError } from "./api";

/** Mensaje para el usuario según el status del canje (contrato: `POST /api/invitaciones/canjear`). */
export function mensajeCanje(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 429) return "Demasiados intentos. Probá de nuevo en unos minutos.";
    if (err.status === 503) return "Las invitaciones no están disponibles en este momento.";
    if (err.status === 409) return "Ya pertenecés a esa PyME.";
    if (err.status === 400) return "El código no es válido: puede haber vencido, estar usado o ser de otro tipo.";
    return err.message;
  }
  return "No se pudo canjear el código";
}

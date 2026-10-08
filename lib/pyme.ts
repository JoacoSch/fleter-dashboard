/** Helpers puros del modelo PyME. */

/** Deja sólo los dígitos del CUIT (el backend lo compara normalizado). */
export function normalizarCuit(cuit: string): string {
  return cuit.replace(/\D/g, "");
}

/** `30712345671` → `30-71234567-1`. Si no tiene 11 dígitos devuelve el original. */
export function formatCuit(cuit: string): string {
  const d = normalizarCuit(cuit);
  return d.length === 11 ? `${d.slice(0, 2)}-${d.slice(2, 10)}-${d.slice(10)}` : cuit;
}

/**
 * Código de invitación en la forma que lo muestra el backend, `XXXXX-XXXXX`.
 * Ignora guiones, espacios y minúsculas, como al canjear. Si no hay 10
 * caracteres devuelve lo que pudo, sin romper mientras se tipea.
 */
export function formatCodigoInvitacion(raw: string): string {
  const limpio = raw.replace(/[\s-]/g, "").toUpperCase().slice(0, 10);
  return limpio.length > 5 ? `${limpio.slice(0, 5)}-${limpio.slice(5)}` : limpio;
}

export function codigoCompleto(raw: string): boolean {
  return raw.replace(/[\s-]/g, "").length === 10;
}

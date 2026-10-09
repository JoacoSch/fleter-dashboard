/**
 * Marketplace (flag dormido del backend: `MARKETPLACE_HABILITADO=false` → 404).
 *
 * Con el modelo nuevo (PyME + choferes + asignación directa) quedan sin uso el
 * panel del gerente, "Viajes disponibles" del conductor y el registro de empresas
 * fleteras. El código y los mocks se conservan, ocultos: si el backend prende el
 * flag, se activa con `NEXT_PUBLIC_MARKETPLACE_HABILITADO=true` y no hay que
 * reescribir nada. Ver `OPEN.md` → D4 (cerrada por este contrato).
 */
export const MARKETPLACE_HABILITADO = process.env.NEXT_PUBLIC_MARKETPLACE_HABILITADO === "true";

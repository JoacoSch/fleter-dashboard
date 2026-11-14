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

/**
 * Licencia opcional en el registro del chofer (pedido del 20-10). El backend la deja detrás de su
 * variable `LICENCIA_OPCIONAL` (default `false`, hoy apagada en staging y production): mientras esté
 * apagada, mandar el registro sin licencia da `400`. Prender las dos juntas.
 */
export const LICENCIA_OPCIONAL = process.env.NEXT_PUBLIC_LICENCIA_OPCIONAL === "true";

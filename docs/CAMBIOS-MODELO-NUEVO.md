# Modelo nuevo — PyME, choferes y viaje interno

Migración de la web al contrato del backend (`context/api-contracts/context.md`,
secciones "Identidad — PyMEs…" y "Viaje interno…"). Hecha en cinco sesiones, del 08 al
09-10-2026. **Nada de esto está verificado contra el backend real ni en un navegador:**
se probó con `tsc`, lint, Vitest y builds en modo MOCK (rutas responden 200).

## Qué cambia en el producto

- `CLIENTE` es un **usuario de una PyME** (organización) con rol `RESPONSABLE` o `MIEMBRO`.
  Un CLIENTE sin PyME ("huérfano") va a `/onboarding`: crea una PyME o canjea un código.
- `CONDUCTOR` es un **chofer** vinculado a una o más PyMEs con un código de invitación
  (de un solo uso, 72 h, se ve una sola vez).
- La PyME **asigna el viaje directo** a un chofer (`ASIGNADO`). El chofer lo confirma
  eligiendo su vehículo (`CONFIRMADO`) o lo rechaza. Inicia en el origen (`CARGANDO`) desde
  la app y sigue como siempre hasta `FINALIZADO`.
- Estados nuevos: `ASIGNADO`, `CONFIRMADO`, `RECHAZADO`, `VENCIDO`. Finales: `RECHAZADO`,
  `VENCIDO`, `CANCELADO`, `FINALIZADO`.
- El marketplace queda **dormido** (`MARKETPLACE_HABILITADO=false` en el backend → 404).
  **Esto cierra D4** (ver `OPEN.md`).

## Sesiones

| # | Qué | Commit |
|---|---|---|
| 1 | Tipos, cliente API (`lib/api-pyme.ts`), estados, auth y guard del huérfano | `aac3c41` |
| 2 | `/equipo` (datos, miembros, invitaciones), `/choferes`, `/perfil` | `08e1583` |
| 3 | `/pedir-viaje`, `/viajes`, `/viajes/[id]` y `/editar`, reasignar, cancelar; Facturación y Analytics leen de la PyME | `c7f1fe9` |
| 4 | Tiempo real: sala `organizacion:{id}`, varios viajes en curso, avisos | `558e738` |
| 5 | Chofer mínimo, admin, marketplace oculto, docs | `650222c` + este cierre |

## Rutas

- PyME: `/panel`, `/viajes`, `/viajes/[id]`, `/viajes/[id]/editar`, `/pedir-viaje`,
  `/viaje-activo`, `/facturacion`, `/choferes`, `/equipo`, `/perfil`, `/onboarding`.
- Chofer: `/conductor` (home: canjear código o ir a sus viajes), `/conductor/mis-viajes`,
  `/conductor/viajes/[id]` (confirmar, rechazar, cancelar), `/conductor/pymes`,
  `/conductor/mis-vehiculos`.
- Admin: igual que antes, con PyME, creador, `causa_cancelacion` y los 4 estados.

## Lo que quedó oculto (no borrado)

Detrás de `lib/flags.ts` (`NEXT_PUBLIC_MARKETPLACE_HABILITADO=true` lo reactiva):
- `/conductor/disponibles` (antes `/conductor`): "Viajes disponibles", primero en aceptar.
- Todo `app/(gerente)/**` (panel de empresa fletera) y `/registro/gerente`.
- La opción "Tengo una empresa fletera" del registro.
Los mocks de gerente siguen en `lib/mocks-gerente.ts`.

## Lo que el chofer NO hace en la web

Iniciar el viaje (valida ventana de inicio y 50 m al origen con la posición del celular),
avanzar de estado y el GPS siguen en la app mobile.

## Pendiente / límites del contrato

- **D5 — foto del remito:** el contrato nuevo tampoco la trae. Sigue siendo el PDF autogenerado.
- **D2 — peso y pallets:** no existen en el contrato; no se simulan en la UI.
- **D3/D6:** ningún total comercial se calcula en el front. Facturación sigue con el total
  informativo; los Route Handlers (`lib/server-pyme.ts`) sólo hacen fetch.
- Se asumió que `costo:actualizar` y `eta:actualizar` traen `id_viaje`; el contrato sólo lo
  muestra en `mapa:actualizar`. Si no lo traen, con varios viajes en curso podrían mezclarse.
- `GET /api/viajes/:id` da 403 al miembro: la web no lo usa para viajes de PyME.
- Un CLIENTE tiene una sola PyME activa; no hay selector de PyME.
- Con `NEXT_PUBLIC_MOCK=true`, Facturación y Analytics siguen usando `lib/mock-historial-cliente.ts`.
- `__tests__/e2e/cliente.spec.ts` se actualizó pero no se corrió (sin navegadores instalados).

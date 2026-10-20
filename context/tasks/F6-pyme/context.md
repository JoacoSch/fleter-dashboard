# F6-pyme — Modelo nuevo: PyME, choferes y viaje interno

**Scope:** WEB
**Depende de:** contrato del backend (Pasos 1 a 4). Pasos 3 y 4: `docs/CAMBIOS-PASO-3-4.md`
**Decisiones que toca:** D4 (cerrada por este contrato). No toca D2/D3/D5/D6.

## Objetivo

La PyME administra su equipo y sus choferes, asigna viajes directo y los sigue en vivo;
el chofer confirma o rechaza desde la web. Detalle y estado: `docs/CAMBIOS-MODELO-NUEVO.md`.

## Contexto necesario

`context/api-contracts/context.md` (Identidad… y Viaje interno…), `OPEN.md`.

## Archivos que toca

`lib/api-pyme.ts`, `lib/types-pyme.ts`, `lib/mocks-pyme.ts`, `lib/flags.ts`,
`app/(cliente)/{equipo,choferes,viajes,pedir-viaje,viaje-activo,lugares,series}`,
`components/{ViajeForm,ParadasEditor,SerieForm}.tsx`, `lib/series.ts`, `app/(onboarding)`,
`app/(conductor)/conductor/**`, `app/(admin)/admin/viajes/**`, `hooks/useViajeActivo.ts`.

## Interfaces que expone

`apiPyme.*` (un método por endpoint), `useOrganizacion()`, `viajesDeMiPyme()` (BFF).

## Qué NO tocar

Código del marketplace (gerente, `/conductor/disponibles`): oculto, no borrado.
No agregar cálculo en el BFF.

## Criterios de done

- [x] `tsc`, lint de lo tocado y Vitest en verde
- [x] Build MOCK por rol (CLIENTE, CONDUCTOR) con rutas en 200
- [ ] Recorrido en navegador de los flujos — **parcial (16-10):** en MOCK, Pasos 3 y 4 (detalle,
      series, lugares). Falta el resto de los flujos de F6
- [ ] Corre contra staging con `NEXT_PUBLIC_MOCK=false`
- [ ] e2e de Playwright ejecutado

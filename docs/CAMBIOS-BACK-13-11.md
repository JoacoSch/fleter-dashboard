# Cambios del 13/14-11-2026 — entrega del backend (pedido del 20-10, Tarea 5 y Precio v2)

Fuente: `context/api-contracts/context.md` (actualizado por el backend el 13-11). Decisión del
usuario: **se aceptan las decisiones del back** → `OPEN.md` **D2 cerrada** (Precio v2).

## 1. Qué cumplió el backend del pedido del 20-10 (`docs/PEDIDO-BACKEND-20-10.md`)

Verificado **leyendo el contrato**. La prueba contra staging (crear cuentas `sim+…@fleter.test` y
recorrer cada punto) quedó sin correr: el permiso se denegó en esta sesión. El script está listo en el
scratchpad de la sesión; para correrlo hace falta autorizarlo.

| Pedido | Estado según el contrato |
|---|---|
| 1. Sin condiciones especiales | ✅ Los viajes (REST y sockets) ya no traen `condiciones_requeridas`; confirmar acepta cualquier vehículo propio, también en viajes viejos; si llegan, se ignoran. |
| 2. `motivo` | ✅ En crear / editar viaje y en series (se copia a cada viaje). Vuelve en el detalle de la PyME y del chofer y en `viaje:asignado` / `viaje:editado`. `null` en viajes viejos. |
| 3. `motivo` y `descripcion` obligatorios | ✅ `400` si faltan o vienen vacíos. 1–120 y 1–500. Un viaje viejo sin `motivo` no se edita sin mandarlo. |
| 4. Licencia opcional | ⚠️ Detrás de `LICENCIA_OPCIONAL` del backend, **apagada** en staging y production. En lecturas puede venir `null`. |

`/health` de staging y production ya responde el formato nuevo (`version`, `uptime_segundos`).

## 2. Bug que el cambio rompía (arreglado)

- **La lista del chofer se caía**: `app/(conductor)/conductor/mis-viajes/page.tsx` hacía
  `v.condiciones_requeridas.map(...)` y el campo ya no viene. Se sacó.
- **El detalle del chofer se iba a caer** con el Precio v2: leía `viaje.creador.nombre` y el chofer ya
  no recibe `creador`. Ahora es opcional (`lib/types-pyme.ts`) y se muestra sólo si viene.
- Los precios del chofer (detalle y tarjeta) ya estaban detrás de `!= null`: ahora no se muestran
  porque no vienen. No se borró ese código.

## 3. Pedido del 20-10 en la web

- `motivo` se manda y se guarda (`ViajeForm`, `SerieForm`); se sacó el rótulo "todavía no se guarda".
  Al editar se precarga; si el viaje es viejo y no tiene motivo, un aviso pide completarlo.
- Se muestra en el detalle del viaje (PyME y chofer) y en el de la serie.
- Mocks: validan `motivo`/`descripcion` como el backend y ya no validan condiciones al confirmar.
- Registro del chofer: la licencia queda obligatoria. Con `NEXT_PUBLIC_LICENCIA_OPCIONAL=true` (prender
  junto con `LICENCIA_OPCIONAL` del backend) pasa a ser opcional y lo vacío no se manda
  (`lib/flags.ts`). Admin: licencia `null` → "Sin cargar".
- Registro del chofer: el bullet "Solo te asignan viajes que tu vehículo puede hacer" ya no era cierto
  (sin condiciones) → "Elegís con qué vehículo hacés cada viaje".

## 4. Tarea 5 — cierre sin "Salir"

- **Finalizar viaje** (PyME): botón en el detalle y en el seguimiento en vivo cuando
  `cierre.cierre_manual_habilitado`, con confirmación que explica dónde se corta el precio
  (`POST …/viajes/:id/finalizar`). Si todavía no se puede, se dice desde qué hora y cuándo se cierra solo.
- Viaje finalizado por la PyME o automáticamente: aviso con quién lo cerró, si quedó incompleto y si
  hay peón sin medir. Paradas `no_visitada` → "No visitada". Salida detectada por GPS → "Salió
  (detectado por GPS)" (PyME) / "Parece que ya saliste: tocá «Salir» en la app" (chofer).
- Sockets: `viaje:cierre_habilitado` y `parada:salida_detectada` releen el viaje (la segunda además
  deja una alerta). La lista del chofer escucha `viaje:finalizado`.

## 5. Precio v2 (D2 cerrada)

La web **no calcula precio**: manda lo declarado y muestra lo que devuelve el backend.

- **Servicio y carga** en el formulario de viaje y de serie (`components/DatosServicio.tsx`): tipo de
  servicio, ayudantes (EQUIPO = 2 fijo), factura A (arranca con `factura_a_por_defecto` de la PyME),
  peajes declarados (vacío = los calcula el backend con Google) y el detalle opcional de la carga
  (tipo, bultos, peso, volumen, pallets, valor declarado). Al editar, lo vacío se manda `null`.
- **Por parada** (`ParadasEditor`): acceso (planta baja / escalera / ascensor), pisos (obligatorio con
  escalera o ascensor) y operación. Con un lugar guardado, sin acceso, el backend copia el del lugar.
- Validaciones locales iguales a las del backend (rangos, escalera ⇒ ayudante o EQUIPO). El backend
  sigue siendo la autoridad.
- **Cotización** (`components/CotizacionPrecio.tsx`, `POST …/viajes/estimar-precio`): a pedido, con
  botón, porque comparte el rate limit de rutas. Muestra total, rango y "cómo se calcula"; si cambiás
  datos después de cotizar, avisa que el precio ya no corresponde.
- **Detalle del viaje**: rango estimado, desglose v2 estimado o medido (`components/DesglosePrecio.tsx`),
  servicio y carga declarados, acceso por parada.
- **Seguimiento en vivo**: el desglose v1 queda para viajes viejos; en v2 se muestra cómo se arma el
  estimado. El acumulado en vivo sigue sin mostrarse (decisión previa).
- **Precio pagado** (`components/PrecioPagadoCard.tsx`): en viajes finalizados, la PyME carga cuánto
  le pagó al chofer (`PUT …/precio-pagado`). Rotulado "no es un pago ni una factura". El panel avisa
  cuántos viajes faltan (`…/precio-pagado/pendientes`).
- **PyME**: "Factura por defecto" en Equipo → datos de la PyME (`factura_a_por_defecto`).
- **Lugares**: acceso y pisos por defecto.
- Etiquetas en `lib/precio-v2.ts` (sólo textos).

## 6. Otros cambios del contrato que tocaban la web

- **Socket**: un rechazo del middleware no reconecta solo. `lib/socket-reintento.ts` reintenta según
  el contrato (`RATE_LIMIT` → `retryAfter`; token → refresca y reintenta; `Usuario no registrado` → no
  reintenta; resto → backoff hasta 30 s). Lo usan `useSocket` y `useViajeActivo`.
- Gerente (marketplace, dormido): su costo acumulado sigue con el desglose v1, tipado aparte.

## 7. Qué queda

- Correr la verificación contra staging (crea cuentas de prueba: pide permiso).
- Licencia opcional: esperar a que el backend prenda `LICENCIA_OPCIONAL` y prender el flag de la web.
- **Capacidad del vehículo**: sigue sin existir (sólo `vehiculo_snapshot`). No hay cómo validar que la
  carga entre en el vehículo.
- Facturación y Analytics suman `precio_real` de viajes v1 y v2; en v2 incluye IVA (si hay factura A)
  y peajes. El total sigue rotulado "informativo" (D3 abierta).
- El remito de los viajes de PyME ya no trae el costo; la Facturación sigue mostrando el precio en la
  web, que es donde lo pone el backend.

## Verificación

- `tsc`, `eslint` y `vitest` en verde (63 tests; 13 nuevos en `__tests__/unit/precio-v2.test.ts`).
- Builds MOCK por rol (`.next-verify-cliente`, `.next-verify-chofer`) recorridos con Playwright
  headless, sin errores de consola: pedir viaje, detalle en curso y finalizado, finalizar el 503,
  cargar el precio pagado del 504, seguimiento en vivo, editar, serie nueva, lugares, equipo, panel; y
  como chofer: lista, detalle asignado y en curso (sin ningún precio a la vista).
- **No** se probó contra staging ni con datos reales.

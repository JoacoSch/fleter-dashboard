# Pedido al backend — 20-10-2026

> **Estado al 13-11-2026** (contrato nuevo; ver `docs/CAMBIOS-BACK-13-11.md`): **1, 2 y 3 cumplidos**.
> **4 a medias**: la licencia es opcional sólo con `LICENCIA_OPCIONAL=true` en el backend, que hoy está
> apagada en staging y production. Verificado leyendo el contrato, no contra staging.

## 1. Sacar las condiciones especiales

La web ya no pide ni muestra `condiciones_requeridas` (en viajes y series) ni las `condiciones` del vehículo.

**Pedido:** sacarlas del modelo de la PyME o, como mínimo, que dejen de validarse al confirmar (`POST /api/choferes/viajes/:id/confirmar`).

**Por qué:** un viaje viejo que tenga condiciones puede rechazar la confirmación de un vehículo que no las cumple, y el chofer ya no tiene dónde cargarlas.

## 2. Campo nuevo: motivo del viaje

Texto libre, obligatorio, de hasta 120 caracteres.

- Se manda en `POST` y `PUT /api/organizaciones/:id/viajes`.
- Se manda en `POST /api/organizaciones/:id/series` y se copia a cada viaje de la serie.
- Se devuelve en el detalle del viaje, tanto en el `GET` de la PyME como en el del chofer.

La web ya lo pide, pero todavía no lo manda porque la API no tiene el campo. Cuando exista, se manda como `motivo`.

## 3. Datos de la carga obligatorios

`descripcion` (las indicaciones para el chofer) y `motivo` pasan a ser **requeridos** en viajes y series. Si vienen vacíos, la API debería responder `400`.

La web ya no deja enviar el formulario sin ellos.

## 4. Licencia opcional en el registro del conductor

**Pedido:** que `nro_licencia` y `licencia_vencimiento` sean **opcionales** en `POST /api/auth/registro-conductor`.

**Por qué:** no se usan en ningún flujo; hoy solo se ven en el admin. Más adelante la verificación va a ser con una foto. Mientras sigan siendo obligatorios, la web tiene que mantener ese paso del registro, porque sin él el alta falla con `400`.

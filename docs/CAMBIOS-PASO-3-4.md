# Pasos 3 y 4 del backend — manejo/peón, lugares guardados y series

Integración del contrato del 16-10-2026 (`context/api-contracts/context.md`, secciones
"Duración estimada, manejo y peón (Paso 3)" y "Lugares guardados y series de viajes (Paso 4)").
**Probado sólo en MOCK**: `tsc`, lint, Vitest, build MOCK de CLIENTE con rutas en 200 y recorrido
en Chrome (detalle con tabla estimado vs real, alta de serie DIAS_SEMANA y MENSUAL 31, cancelar
serie, badge de serie en el viaje, lugares). **No verificado contra staging.**

No toca decisiones ABIERTAS: el precio no cambia (D2), nada nuevo se calcula en el BFF (D6). Los
tiempos, diferencias y distancias vienen del backend; el front sólo cambia unidades (horas → "1h 15min").

## Paso 3 — duración en manejo y peón

- **Tipos:** `estimado` / `real` por viaje (`TiemposViaje`) y tiempos por parada (`TiemposParada`).
- **Detalle de la PyME** (`/viajes/[id]`): duración estimada y real con el desglose manejo · peón;
  km planificados del backend (`estimado.distancia_km`) y recorridos por GPS (`real.distancia_km`),
  con la medición del mapa sólo como respaldo para viajes viejos. Card nueva **"Estimado vs real"**:
  por parada, llegada / peón / manejo estimados y reales y `diferencia_min`.
- **Seguimiento en vivo** (`/viaje-activo`): cada parada muestra "en camino · llega ~hh:mm", "en la
  parada desde…", "llegó · salió…". `viaje:estado_cambiado` con `id_parada` relee el viaje. El cartel
  de finalizado muestra la duración real (manejo · peón) y lleva al detalle.
- `DESCARGANDO` se rotula **"En parada"**: desde el Paso 3 es carga o descarga.
- **Chofer web:** distancia planificada, manejo · peón y hora estimada de cada parada. El botón
  "Salir" es de la app mobile: la web no lo implementa (igual que iniciar y confirmar parada).
- Errores de Google (`503` / `400 No hay una ruta…`) llegan con su texto al formulario. La web no
  llama a `estimar-costo`, así que la advertencia de no llamarlo en cada cambio no aplica.

## Paso 4 — lugares guardados y series

- **`/lugares`**: alta, edición y borrado lógico. Nombre único sin distinguir mayúsculas (lo valida
  el backend).
- **Paradas** (`components/ParadasEditor.tsx`, compartido por viaje y serie): cada parada se escribe
  o se elige de "Guardados" y se manda como `{ id_lugar }`. Tope de **10 paradas**. El detalle muestra
  el nombre del lugar (o "(borrado)").
- **Editar un viaje:** una parada conserva el vínculo con el lugar sólo si el lugar sigue activo y en
  las mismas coordenadas; si lo movieron, se manda como coordenadas para que guardar no la mueva.
- **`/series`**, **`/series/nueva`**, **`/series/[id]`**: lista con resumen por estado, alta (diaria,
  días de la semana, semanal, mensual; hora y fechas de Argentina; ventana ≤ 30 días), resultado con
  salteadas y ajustadas a fin de mes, detalle con los viajes y "Cancelar serie" (no toca los viajes).
- Badge **"Serie #N"** en el detalle del viaje. Sockets: `serie:asignada` refresca la PyME y la lista
  del chofer; `serie:cancelada` refresca la lista de series.
- Desvincular (PyME o chofer) informa `series_borradas`.

## Límites

- Los mocks viven en memoria del navegador: recargar la página los reinicia.
- El `400` de "la serie no genera ningún viaje" trae `salteadas` en el body; la web muestra sólo el
  mensaje.
- `precio_estimado` ahora llega con decimales largos (`1223.611…`) y `formatARS` no redondea: se ve
  "$1.223,611". Redondear para pantalla es una decisión de D6 — no se tocó.

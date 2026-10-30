# Landing — lo que se promete y todavía no está

> 21-10-2026. Lista para el equipo: cada punto es algo que la landing (actual o la v2)
> menciona y el producto todavía no hace. Contexto completo en `docs/landing-research.md`.

## Se promete en la landing y falta construir

| # | Qué promete | Qué falta | Quién |
|---|---|---|---|
| 1 | **Foto del remito conformado**: el chofer saca la foto del remito firmado y queda en el viaje con ubicación y hora. | Backend: recibir la foto en `confirmar-parada`, guardarla por parada y devolverla en el detalle del viaje y en el remito. App del chofer: cámara y subida. Web: mostrarla en el detalle. Hoy solo existen ubicación, hora y radio de 50 m (`OPEN.md` → D5). | Back + app + web |
| 2 | **Peso y pallets de la carga** al pedir un viaje. | Backend: `peso_kg` y `cantidad_pallets` en el alta, el detalle y el remito, y capacidad del vehículo. Web: campos en el formulario. Hoy la carga es solo motivo e indicaciones (`OPEN.md` → D2). | Back + web |
| 3 | **Liquidación a la flota a la manera de cada empresa**: por viaje, quincena, mes o kilómetro, con todos los viajes de cada chofer juntos. | Hoy `/facturacion` muestra remitos por mes y un total informativo. Plan: (a) los primeros clientes, a mano; (b) tipos predefinidos; (c) parámetros que el cliente combina. Sigue abierto en `OPEN.md` → D3. | Producto + back + web |
| 4 | **Exportar los viajes.** | Botón y archivo de exportación. Está por salir. | Web |

## No se promete todavía (sale de la landing hasta que exista)

| # | Qué | Estado |
|---|---|---|
| 5 | **Verificación del chofer**: chequeo de la licencia al loguearse en la app. | No existe; la licencia no se usa en ningún flujo. La landing actual dice "Conductores verificados: cuando tu flota no alcanza…", que además suena a marketplace. |
| 6 | **Viajes agrupados por cliente de la PyME** ("Empresas cliente"). | No existe. Lo más parecido son los lugares guardados. |
| 7 | **"Funcionando en una semana" / "7 días".** | Sin evidencia hasta tener clientes andando. Si se quiere volver a decir, alguien tiene que poder cumplirlo. |

## Para publicar la v2 hace falta

| # | Qué | Quién |
|---|---|---|
| 8 | Que el **formulario de contacto envíe** (hoy es una maqueta). Definir servicio de mail (el dominio usa Zoho). | Web + decisión |
| 9 | **Número de WhatsApp** comercial. | Negocio |
| 10 | **Equipo**: nombres, roles, fotos y una línea sobre por qué arman Fleter. | Equipo |
| 11 | **Modelo de precio** para el FAQ "¿Cuánto cuesta?" (aunque sea sin cifras: "un fijo por viaje"). | Negocio (`OPEN.md` → D2, D4) |

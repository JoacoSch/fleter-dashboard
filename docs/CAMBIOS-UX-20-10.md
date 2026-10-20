# Cambios UX — comentarios del 19-10-2026

> Hecho el 20-10 en `main`, sin pushear. Compila (`tsc`, `next build` MOCK), los tests
> unitarios pasan y las páginas del cliente responden 200 en un build MOCK. **No se
> recorrió en el navegador**: Chrome no estaba conectado. Los mapas y el layout falta
> mirarlos a mano. Nada de esto se verificó contra el backend real.

Pedidos al backend que salen de acá: `context/tasks/pendiente.md` → "Pedidos del 20-10".

## Hecho

| Comentario | Qué se hizo | Dónde |
|---|---|---|
| Espaciado de /onboarding | Los dos formularios no tenían clase y los campos quedaban pegados. Ahora usan `.auth-form` (gap 16), las tarjetas "Crear / Tengo un código" se separan del form y marcan la elegida (usaban `is-active`, que no tiene estilo; el CSS espera `is-selected`). | `app/(onboarding)/onboarding/page.tsx` |
| Espaciado general | Pasada con la skill **impeccable** (`layout`), recorriendo cliente, conductor y auth en el navegador a 1512 px. Ver "Pasada de espaciado" abajo. | `globals.css` y páginas |
| Lenta | Ver "Diagnóstico de lentitud" abajo. | — |
| Espacio vacío a la derecha | El contenido se centra con un tope de 1440 px y `page-medium` / `page-wide` pasan de 840 / 1000 a 960 / 1240. Pedir viaje, Editar y Nueva serie usan el ancho con el mapa. | `app/tokens/spacing.css`, `app/globals.css` |
| Cerrar la sidebar | Botón en el borde (aparece al pasar el mouse): la pliega al riel de íconos de tablet. Se recuerda en `localStorage`. | `components/shells/AppShell.tsx` |
| Licencia en el registro del conductor | **No se sacó.** El backend la exige (`nro_licencia` y `licencia_vencimiento` requeridos) y el admin la muestra. Pedido al back que sean opcionales; cuando lo sean, se borra el paso. | `pendiente.md` |
| Ver la contraseña | `PasswordInput` con botón de ojo en login y los tres registros. | `components/PasswordInput.tsx` |
| Mensajes cerrables | Todos: el banner de viaje en curso (se oculta hasta que arranque otro viaje), los avisos del shell y todos los mensajes de error/aviso. | `components/Aviso.tsx`, `ClienteShell.tsx` |
| Mapa mientras se crea el viaje | Mapa a la derecha que dibuja el recorrido a medida que se eligen las paradas (también en Editar y en Nueva serie). | `components/MapaParadas.tsx`, `ViajeForm.tsx`, `SerieForm.tsx` |
| Sacar íconos de Google y mapa más lindo | Sin íconos de lugares ni transporte, paleta cálida, línea naranja con borde blanco. **Para eso se dejó de usar `mapId`**: con Map ID Google ignora el estilo por código. Los pines pasan de `AdvancedMarker` (que exige Map ID) a un overlay HTML propio con el mismo CSS. | `components/MapaRutaCanvas.tsx` |
| Eliminar condiciones especiales | Fuera del formulario de viaje, de la serie, del alta de vehículo, de los detalles (PyME, chofer, serie), de las tarjetas, de Choferes y del admin. Ya no se mandan. El panel del gerente (dormido) no se tocó. | varios |
| Motivo del viaje | Campo obligatorio en viaje y serie. **No se guarda**: no hay campo en la API. Está rotulado "Todavía no se guarda". | `ViajeForm.tsx`, `SerieForm.tsx` |
| Selector personalizado | `Select` propio (botón + lista, teclado, tema oscuro) en lugar de los `<select>` nativos de cliente, chofer y admin. La fecha y hora del viaje y las fechas de la serie usan el `FechaPicker` existente. | `components/Select.tsx` |
| Errores más lindos | Un solo componente `Aviso` (error / warn / ok / info) con ícono y cierre. Reemplazó `error-banner`, `auth-error`, `error-text` y los `note--warn` sueltos fuera del gerente. | `components/Aviso.tsx` |
| Dos decimales en el precio | `formatARS` y `fmtPrecio` siempre con dos decimales (`$1.409,72`). Tests actualizados. | `lib/utils.ts` |
| Autoelegir el vehículo si hay uno solo | Al confirmar un viaje, si el chofer tiene un solo vehículo queda elegido. | `app/(conductor)/conductor/viajes/[id]/page.tsx` |
| Hueco debajo del mapa al confirmar (chofer) | El mapa tenía alto fijo (380 px) y la tarjeta de al lado crecía con el selector y los botones. Ahora acompaña el alto de la fila. | `.vd__map` en `globals.css` |
| ¿Iniciar el viaje desde la web? | **A propósito, por contrato.** `POST /api/choferes/viajes/:id/iniciar` exige la posición del celular a ≤ 50 m del origen y estar dentro de la ventana de inicio. Además iniciar arranca el GPS, que sale del celular. La web no tiene ninguna de las dos cosas. | contrato, líneas ~5100-5145 |
| Todos los campos de carga requeridos | Motivo e indicaciones obligatorios en la web. Pedido al back que también lo sean ahí. | `pendiente.md` |
| Tarde en rojo / temprano en amarillo | En la tabla de tiempos del detalle, la diferencia es una pastilla roja (tarde) o amarilla (temprano) cuya intensidad crece con el desvío hasta 30 min. | `tonoDiferencia` en `lib/viajes.ts`, `viajes/[id]/page.tsx` |

## Pasada de espaciado (skill impeccable → layout)

Instaladas: `emil-design-eng` (Emil Kowalski: animación y pulido, no trae reglas de
espaciado) e `impeccable` (pbakaus). De impeccable se siguieron `layout.md` y
`craft-floor.md` a mano: **no se corrió su lanzador**, que en el primer uso descarga y
ejecuta un binario.

| Dónde | Problema | Arreglo |
|---|---|---|
| Pedir viaje, Editar, Nueva serie | La bajada del título quedaba flotando en el extremo derecho | `.section-header > h2 + p` va debajo del título |
| Formularios de viaje y serie | Caja gris de ayuda debajo de cada campo, compitiendo con los campos | Texto de ayuda (`.hint`), sin caja |
| Equipo | Columna de 560 px y el resto de la pantalla vacío | Datos e invitaciones a la par, miembros a todo el ancho |
| Choferes | Igual | Grilla de tarjetas que llena el ancho |
| Perfil | Igual | Tarjetas en dos columnas |
| Mis PyMEs (chofer) | Lista de 560 px y canje de 480 px pegados a la izquierda | Lado a lado |
| Mis vehículos (chofer) | Lista de una columna | Grilla de dos |
| Conductor (todas) | Barra superior vacía que sólo ocupaba alto | Sacada |
| Registro de vehículo | 5 campos en grilla de 3: Año y Color sueltos en una fila a medias | Patente + Color, después Marca + Modelo + Año |
| Bienvenida del chofer | Formulario único a todo el ancho | Columna angosta centrada (una sola tarea) |

Los cinco campos del vehículo (patente, marca, modelo, año, color) son **obligatorios**
en `POST /api/conductores/mis-vehiculos`, así que ninguno se sacó.

## Diagnóstico de lentitud

**Causa principal (local y producción):** una cascada de pedidos en serie antes de
que cada página empiece a pedir sus datos.

1. El layout del servidor pide `/api/auth/me` (necesario para el guard de rol).
2. En el browser, Firebase restaura la sesión.
3. `POST /api/auth/cookie` y **después** otra vez `/api/auth/me`.
4. Recién ahí `useOrganizacion` tenía el id de la PyME y las páginas arrancaban.
5. En Analytics y Facturación, el BFF volvía a pedir `/api/auth/me` antes de traer los viajes.

**Arreglado:**
- Las páginas del cliente usan la sesión que el layout ya resolvió en el servidor
  (`hooks/useSesionServidor.tsx`), así que piden sus datos en el primer render.
- La cookie y `/auth/me` del cliente van en paralelo.
- El browser le pasa la PyME a los BFF (`?org=`) y se saltea su `/auth/me`. No abre
  permisos: el backend igual verifica con el token que el usuario sea de esa PyME.

**No se puede arreglar desde la web:**
- La latencia del backend en Railway y la base en Neon (arranque en frío). Cada pedido
  paga ese tiempo.
- En local, `next dev` compila cada ruta la primera vez que se abre.
- En MOCK cada pedido tiene 300 ms de demora artificial (`lib/api.ts`).

## Pendiente de revisar a mano

- Mapas: estilo, pines y línea (la pestaña automatizada no dibuja Google Maps).
- Sidebar plegada en las cuatro shells.
- El centrado de páginas con los anchos nuevos, en 1280, 1440 y 1920.

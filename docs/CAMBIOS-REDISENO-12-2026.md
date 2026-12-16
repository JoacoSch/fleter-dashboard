# Rediseño de la web de la PyME (12-2026)

Rama `rediseno-pyme`, un commit por pantalla. El diseño vino en la carpeta "Fleter - pantallas
nuevas de la PyME" (capturas, vista estática y prototipo de cada una, `LEEME primero.md` y
`tokens.css`). El contrato es `API.md` del back (`SamuelNakab/nombre-proyecto-back`, `main`,
`1cab0b8` del 11-12-2026); lo que usa el rediseño está copiado al final de
`context/api-contracts/context.md`.

**Estado:** implementado y recorrido en el navegador **en MOCK**. **No se probó contra staging.**
lint, Vitest (97) y build en verde; Playwright (12) en verde.

## Qué cambió

### Base (todas las pantallas de la PyME)
- **Encabezado arriba** en lugar de la barra lateral (`components/shells/ClienteShell.tsx`): logo,
  cápsula Analytics · Viajes (con el número) · En curso (con un punto) · Series · Lugares ·
  Facturación · Choferes · Equipo, "+ Asignar viaje" y el avatar, que lleva a `/perfil`.
  Se fueron la barra lateral, el menú del avatar, la lista de viajes recientes y el banner de viaje
  en curso. Los avisos de rechazo, cancelación y vencimiento siguen, debajo del encabezado.
  Conductor y admin conservan su shell.
- **Permisos** (`hooks/useOrganizacion.ts`): `esDueno`, `permisos`, `puede(p)` y `suspendida`.
  Si `/me` no trae los campos, todo permitido, como antes.

  | Elemento | Permiso |
  |---|---|
  | Analytics | `ANALYTICS` |
  | Viajes, En curso, Series, Lugares, Facturación | `VER_VIAJES` |
  | Choferes | `CHOFERES` o `GESTIONAR_VIAJES` (con solo este último, de lectura) |
  | "+ Asignar viaje" y todo lo que cambia algo | `GESTIONAR_VIAJES` |
  | Equipo | siempre |

- El socket `organizacion:permisos_actualizados` (y `organizacion:suscripcion_actualizada`) refresca
  el perfil sin recargar.
- **PyME suspendida** (`suscripcion.puede_operar === false`): aviso fijo debajo del encabezado y se
  deshabilitan asignar, editar, crear series y crear o borrar lugares. Un 403 `PYME_SUSPENDIDA`
  muestra el mismo aviso.
- `ApiError` guarda el body: `codigoError(err)` y `esStatus(err, n)` en `lib/api.ts`.
- Se fueron `apiPyme.cambiarRol` y todo "Promover / Degradar" (el back sacó `PUT /miembros/:id/rol`).
- Componentes comunes en `components/ui/`: `Capsula` (pastilla que sigue al mouse), `Recibo` (con
  picos) y `Corte`, `Info` (el ⓘ, en un portal para que no se corte), `Esqueleto`, `Interruptor` y
  `ConfirmarEnLinea`. Estilos en `styles/pyme/*.css` sobre los tokens de `app/tokens` (incluido el
  tema oscuro). Manrope suma el peso 800.

### Las 9 pantallas
| Pantalla | Ruta | Datos |
|---|---|---|
| Acceso | `/login`, `/registro` (una sola pantalla con pestañas) | Misma lógica de Firebase y registros; `/registro/conductor` → `/registro?tipo=conductor` |
| Analytics | `/panel` | `GET /analytics?desde&hasta&agrupar` + una segunda llamada con el período anterior |
| Asignar un viaje | `/pedir-viaje` | `choferes`, `lugares`, `estimar-precio`, `POST /viajes` |
| Editar un viaje | `/viajes/[id]/editar` | Solo ASIGNADO o CONFIRMADO; el PUT manda solo lo que cambió |
| Programar una serie | `/series/nueva` | `POST /series` (una por llamada) |
| Choferes | `/choferes` | `GET /choferes`, vista previa de desvinculación, `POST /invitaciones {CHOFER}` |
| Lugares | `/lugares` | Google Places (`AddressInput`), `POST` y `DELETE /lugares` |
| Equipo | `/equipo` | Miembros, permisos, transferir, sacar, salir, invitar, datos e historial |
| Perfil | `/perfil` | `/me`, `PUT /auth/perfil`, `GET /:id`, `DELETE /auth/cuenta`, tema |

Se borraron, sin uso: el BFF `app/api/analytics/cliente`, `components/ViajeForm.tsx`,
`SerieForm.tsx`, `CotizacionPrecio.tsx` y `MapaParadas.tsx`. `lib/analytics-cliente.ts` queda
porque Facturación usa sus tipos.

### Decisiones tomadas al implementar
- **Asignar:** `motivo` y `descripcion` son obligatorios en el back y no estaban en el diseño: van
  en un paso final, "¿Algo para el chofer?" ("Para qué es" e "Indicaciones para el chofer").
  "No hace falta, saltear" saltea solo los datos de carga.
- **"Qué es" de la carga** no tiene campo en el back: se guarda como primera línea de la
  descripción (`Carga: Cajas, Pallets.`) y se lee de ahí al editar (`lib/asignar.ts`).
- **Peso:** se manda `peso_kg` con el tope del rango (100, 500, 1.000); "Más de 1.000" abre un
  campo (hasta 45.000).
- **Paradas:** solo desde lugares guardados (`{ id_lugar }`). En editar, una parada vieja sin lugar
  se muestra con su dirección y se manda como estaba.
- **Precio:** todo sale de `estimar-precio` (total, rango, Sale / Llega / Duración, km). El front
  no calcula precios.
- **Serie:** con varios días del mes se crea una serie `MENSUAL` por día, una tras otra; si alguna
  falla se avisa cuál. La vista previa de fechas (`fechasDeSerie`) es cálculo de pantalla, con tests.
  La ventana del back es inclusiva: la tira muestra 31 días.
- **Choferes:** el filtro usa los `tipo_vehiculo` que hay (Utilitario, Furgón…), no Livianos /
  Medianos / Pesados, que el back no modela.
- **Lugares:** editar el acceso por defecto de un lugar salió de esta pantalla (no está en el
  diseño). Los lugares que ya lo tienen lo siguen aplicando al asignar.
- **Equipo:** el dueño va primero; "Salir de la PyME" para el dueño queda deshabilitado con ⓘ.
  `UserProfile` suma `id_usuario` (lo trae `/me`) para marcar "(vos)".
- **Perfil:** "Editar" cambia nombre, apellido y teléfono (lo que acepta `PUT /api/auth/perfil`);
  el DNI no. El tema pasó acá como interruptor "Tema oscuro".
- **Acceso:** se mantiene el DNI y Nombre / Apellido por separado; "Continuar con Google" solo para
  PyME. Se omitió la línea de términos.

## Qué quedó oculto por falta de datos
- **Horarios ocupados del chofer** en asignar: no hay agenda en el back. Solo se deshabilitan las
  horas pasadas y las que no cumplen `NEXT_PUBLIC_ANTICIPACION_MINIMA_MINUTOS`.
- **Las rayitas de cuánto afina el precio** cada dato de carga: la carga no entra en la fórmula.
- **El total estimado de la serie:** sería multiplicar precios en el front. Se muestra el precio
  por viaje.
- **"Semana por medio"** en las series.
- **Cantidad de viajes** por chofer y por lugar, y **capacidad del vehículo** (kg, m³).
- **"Avisos por mail"** en el perfil.
- **Recargo horario aparte:** ya va dentro del total.

## Cómo probarlo en MOCK
```
NEXT_PUBLIC_MOCK=true NEXT_PUBLIC_MOCK_ROLE=CLIENTE npm run dev
```
- `NEXT_PUBLIC_MOCK_PERMISOS=VER_VIAJES,ANALYTICS` (o cualquier lista): miembro con esos permisos.
  Sin la variable o con `DUENO`: dueño.
- `NEXT_PUBLIC_MOCK_SUSPENDIDA=true`: PyME suspendida.
- El mapa de Google muestra "no se puede cargar" sin clave: es esperable.

Recorrido en MOCK, comparando con las capturas:
- **Como dueño**, a 1440 y en claro, las 9 pantallas, con los flujos completos (asignar un viaje,
  editar uno CONFIRMADO, crear una serie, la confirmación de desvincular, invitar, permisos, historial y el aviso de
  borrar la cuenta siendo dueño con miembros).
- **En oscuro:** Editar, Choferes, Lugares, Equipo y Perfil.
- **A 1280:** Asignar, Editar, Equipo y Perfil.
- **Como miembro con `VER_VIAJES,ANALYTICS`:** el menú sin Choferes ni "+ Asignar viaje", Choferes
  sin permiso, Lugares de solo lectura, Equipo solo con Miembros y Perfil sin datos fiscales.
- **PyME suspendida:** el aviso del encabezado, Asignar deshabilitado y Lugares sin crear ni borrar.
  Desvincular e invitar choferes siguen disponibles: el pedido no los incluye entre lo que se apaga.

En MOCK el perfil existe solo en el cliente, así que el encabezado filtra el menú y muestra la
suspensión recién después de montar (si no, la hidratación falla). Con el back real no cambia nada.

## Qué falta probar contra staging
1. **Permisos en vivo:** cambiarle permisos a un miembro con su sesión abierta y ver que el menú
   cambie sin recargar (`organizacion:permisos_actualizados`).
2. **Transferir la PyME** y que los dos vean el cambio.
3. **Borrar la cuenta:** dueño con miembros (409 `DUENO_CON_MIEMBROS`), dueño único (la PyME queda
   suspendida), sesión vieja (401 `REAUTENTICAR`) y viaje en curso (409 `VIAJE_EN_CURSO`).
   **Crea y borra cuentas: pedir permiso antes.**
4. **Serie mensual con varios días** (varias llamadas seguidas) y una serie con días 29–31
   (`ajustadas`).
5. **Analytics** con datos reales: que `periodo_anterior`, `evolucion` y `por_estado` den lo que
   dibuja el recibo.
6. **Asignar y editar** con `estimar-precio` v3 y paradas viejas sin lugar.
7. **Desvincular** un chofer con viajes y series, y con uno en curso (409).
8. **Google Places** en Lugares con la clave real.

## Versión de celular (15-12)

Lo que pide `celular/` del paquete de diseño, debajo de 760 px (`hooks/useCelular.ts`, `MEDIA_CELULAR`).
Arriba de ese ancho no cambia nada: la compu es la del rediseño de arriba.

- **Componentes** en `components/celular/`: `Barras` (barra de arriba, barra de abajo con Inicio / Viajes /
  Asignar / En curso / Más, barra sobre el mapa, pie fijo, página que tapa todo), `Lista` (grupos, filas, datos,
  avatar), `Segmentado` (segmentado, chips, contador) y `Hoja` (hoja que sube desde abajo). Estilos en
  `styles/pyme/celular.css`, prefijo `cel-`.
- **Comunes que cambian solos en el celu:** `Capsula` → segmentado; `ConfirmarEnLinea` → hoja de abajo; `Info` →
  se abre tocando, en una caja gris a lo ancho.
- **`ClienteShell`:** sin el encabezado de arriba; barra de arriba con título y volver; barra de abajo salvo en
  Asignar, Editar y Programar una serie (pantalla completa). Las pantallas viejas (Viajes, Series, Facturación,
  detalle) usan la barra por defecto y su contenido de siempre.
- **Pantalla nueva `/mas`** (sólo celu; en la compu redirige a `/panel`): perfil, Series, Lugares, Facturación,
  Choferes, Equipo y Cerrar sesión, según permisos.
- **Inicio, Choferes, Lugares, Equipo, Perfil:** versión de celu en la misma página (`if (celular)`), con la misma
  lógica (en Equipo y Choferes la lógica se sacó a hooks para no duplicarla).
- **Asignar, Editar y Serie:** mapa arriba y hoja con los pasos de a uno, en el orden del diseño (Recorrido,
  Vehículo, Chofer, Cuándo, Detalles) y al final Revisar. Editar arranca en Revisar. Mismo estado y mismos
  pasos que la compu (`components/asignar/AsignarCelular.tsx`). El precio sigue saliendo de `estimar-precio`.
- **Arreglo de paso:** el ⓘ (`Info`) ahora es un `span role="button"`: iba dentro de botones (vehículo,
  ayudantes) y React avisaba `<button>` dentro de `<button>`.

**Diferencias con el diseño, a propósito:** lo que el back no tiene sigue oculto también en el celu (agenda del
chofer, viajes por chofer y por lugar, "Semana por medio", "Avisos por mail"). Los pasos usan las mismas piezas
de la compu, apretadas a una columna, en lugar de redibujar cada control.

**Recorrido en MOCK** a 390 px en Chrome: todas las pantallas y el alta completa de un viaje. No se probó en un
celular real ni contra staging o producción.

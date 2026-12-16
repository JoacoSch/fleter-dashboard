---
project: Fleter dashboard
status: active        # active | paused | done
updated: 2026-12-16
---

<!-- Antes de tomar algo de acá, leer OPEN.md: lo que toca una decisión ABIERTA no se implementa. -->

## Now
- [ ] Probar "Continuar con Google" y el registro en fleter.com.ar después del redeploy del 15-12 (el bundle ya trae popupRedirectResolver) !high
- [ ] Probar el rediseño de la PyME (compu y celu) contra el backend real: se desplegó a producción el 15-12 sin probarlo contra staging !high
  docs/CAMBIOS-REDISENO-12-2026.md → "Qué falta probar contra staging" (borrar cuenta crea y borra cuentas: pedir permiso)
- [ ] Probar la versión de celular en un teléfono real (iOS Safari y Android Chrome): teclado, safe areas, hojas de abajo !high
- [ ] Viajes, Series, Facturación y el detalle del viaje no tienen versión de celu en el diseño: se ven con su diseño viejo a una columna !low
- [ ] Probar el registro nuevo contra staging (mail, Google, 409 de DNI y `/completar-registro`): crea cuentas, pedir permiso !high
  docs/CAMBIOS-REGISTRO-14-12.md
- [ ] Verificar contra staging el pedido del 20-10, el Precio v2 y la Tarea 5 (crea cuentas sim+…@fleter.test: pedir permiso) !high
  docs/CAMBIOS-BACK-13-11.md
- [ ] Key de Maps web-staging: falta que la pase el compañero; cargarla en Vercel Preview y .env.local (hoy Preview no tiene NEXT_PUBLIC_GOOGLE_MAPS_KEY) !high
- [ ] Keys de Maps (compañero): Maps JavaScript API + Places API (New) + Routes API, restringidas por referrer (prod: fleter.com.ar/*, www.fleter.com.ar/*; staging: localhost:3000/*) !high
- [ ] Probar fleter.com.ar contra el backend de producción (login, registro, Google, mapa, viaje) con el Firebase fleter-prod: el cambio del 15-12 no se abrió en un navegador !high
- [ ] Dominio fijo para Preview (staging.fleter.com.ar): hoy cada preview tiene URL distinta y Firebase no acepta comodines !low

## Next
- [ ] Prender NEXT_PUBLIC_LICENCIA_OPCIONAL cuando el backend prenda LICENCIA_OPCIONAL
- [ ] Facturación: mostrar la liquidación del backend en lugar del total informativo, cuando cierre D3
- [ ] Pedir foto de la licencia del conductor para verificarla !low
- [ ] Endurecer contra XSS: el idToken de Firebase vive en JS y viaja como Bearer, así que un XSS lo puede leer
  Agregar Content-Security-Policy (el script inline del tema en app/layout.tsx necesita nonce o hash),
  revisar que ningún dato del usuario se renderice como HTML, y evaluar pasar las llamadas por Next con la cookie httpOnly
- [ ] Endurecer contra CSRF: la cookie `token` es sameSite=lax (app/api/auth/cookie/route.ts)
  Revisar los Route Handlers que cambian estado (POST/DELETE /api/auth/cookie): chequear Origin o usar sameSite=strict

## Blocked
- [ ] D1 segmento y D3 cobro: abiertas hasta tener datos de clientes y facturas (OPEN.md)
- [ ] Capacidad del vehículo (kg, m³, pallets): el backend no la modela todavía (context/tasks/pendiente.md)
- [ ] Rediseño: agenda del chofer (horas ocupadas), cantidad de viajes por chofer y por lugar, "Semana por medio" y "Avisos por mail" no existen en el back: quedaron ocultos (docs/CAMBIOS-REDISENO-12-2026.md)
- [ ] Registro de usuarios no atómico, deja cuentas huérfanas: lo arregla el backend (context/tasks/pendiente.md)
- [ ] Licencia opcional: espera a que el backend prenda LICENCIA_OPCIONAL (docs/PEDIDO-BACKEND-20-10.md)

## Done
- [x] Producción no llegaba al backend (registro de chofer daba 405): NEXT_PUBLIC_API_URL valía "[SENSITIVE]" en Production y Preview desde el 11-12. Recargada con las URLs de Railway (prod y staging) y redeploy (16-12, fleter-h5jix9wf1). `vercel env pull` la muestra vacía: verificar en el bundle
- [x] Producción volvió a "[SENSITIVE]" (URL del back + apiKey/authDomain/projectId de Firebase): a las 00:15 del 16-12 se subió un deploy `--prebuilt` armado localmente, que hornea las variables sensibles como ese texto. Redeploy con build en Vercel (fleter-r8eev2dax); bundle verificado: back de Railway prod, Firebase fleter-prod válida. No usar `vercel deploy --prebuilt` en este proyecto
- [x] Rediseño de la PyME mergeado en main (rama `rediseno-pyme`) y versión de celular de las 10 pantallas del paquete de diseño (15-12); docs/CAMBIOS-REDISENO-12-2026.md → "Versión de celular"
- [x] Redeploy a producción con el fix de Google (15-12, main 4f41435, fleter-kuk1fbony); .next-vfy-* excluido del deploy en .vercelignore
- [x] Google en producción roto otra vez (15-12): el deploy de cb4aa68 salió sin el fix de popupRedirectResolver (estaba sólo en local); rebase sobre origin/main
- [x] Registro con Google ya no espera endpoint nuevo: el front usa registro-cliente con token y /completar-registro (docs/CAMBIOS-REGISTRO-14-12.md)
- [x] Rediseño de la web de la PyME (12-2026): encabezado, 9 pantallas, permisos, suscripción, analytics del back y borrar cuenta, recorrido en MOCK
- [x] Producción apunta al backend de PRODUCTION (15-12): NEXT_PUBLIC_API_URL de Vercel (production) = nombre-proyecto-back-production.up.railway.app y redeploy. Preview sigue en staging
- [x] Deploy a producción del 15-12 (main cb4aa68, registro que entra directo) con la CLI: fleter.com.ar
- [x] Registro de PyME que entra directo (14-12): cuenta en Firebase desde el front + `registro-cliente` con token; registro con Google; pantalla `/completar-registro` (docs/CAMBIOS-REGISTRO-14-12.md)
- [x] Dev server: turbopack.root fijado en la raíz (un package-lock.json en ~/Developer rompía el React Client Manifest)
- [x] "Continuar con Google" daba auth/argument-error desde cb371d7: initializeAuth sin popupRedirectResolver (lib/firebase.ts)
- [x] Keys rotadas: Vercel Production → Firebase fleter-prod + Maps web-prod + backend production; Preview y .env.local → Firebase fleter-staging + backend staging (11-12)
- [x] Deploy a producción con la config nueva (fleter-l7z7xi3us, 11-12); fleter.com.ar y www ya autorizados en fleter-prod
- [x] Ruta del mapa y km del chofer por Routes API (lib/ruta-google.ts) en lugar de Directions API, que es legacy y no está en las keys nuevas
- [x] Commit y push a main de la tanda del 13-11 (contrato nuevo, D2 cerrada, Precio v2, Tarea 5)
- [x] Contrato del 13-11 en la web: motivo, sin condiciones (arreglado el crash de la lista del chofer), Tarea 5 (finalizar, cierre automático), Precio v2 (servicio y carga, acceso por parada, cotización, desglose, precio pagado) y reintento del socket
- [x] D2 cerrada: se aceptan las decisiones del back (Precio v2)
- [x] Mandar `motivo` al backend (ya existe el campo)
- [x] Sacar del repo los builds `.next-vfy-*` commiteados por error; ignorados en git y eslint
- [x] e2e (auth + cliente) corrido en verde con la landing v2 mergeada a main
- [x] El modelo nuevo (PyME, choferes, viaje interno) funciona contra el backend real
- [x] Finalizar viaje (Paso 3) probado contra staging con ubicación simulada: script + colección Postman (scripts/postman/README.md)
- [x] Comentarios del 19-10: mensajes, selector, mapa en el formulario, sin condiciones
- [x] Pasada de espaciado y espacio vacío del layout
- [x] Pasos 3 y 4: contrato, pendientes al back y CAMBIOS-PASO-3-4

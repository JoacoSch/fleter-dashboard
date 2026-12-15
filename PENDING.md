---
project: Fleter dashboard
status: active        # active | paused | done
updated: 2026-12-15
---

<!-- Antes de tomar algo de acá, leer OPEN.md: lo que toca una decisión ABIERTA no se implementa. -->

## Now
- [ ] Revisar y mergear el PR del rediseño de la PyME (rama `rediseno-pyme`) y probarlo contra staging !high
  docs/CAMBIOS-REDISENO-12-2026.md → "Qué falta probar contra staging" (borrar cuenta crea y borra cuentas: pedir permiso)
- [ ] Probar el registro nuevo contra staging (mail, Google, 409 de DNI y `/completar-registro`): crea cuentas, pedir permiso !high
  docs/CAMBIOS-REGISTRO-14-12.md
- [ ] Verificar contra staging el pedido del 20-10, el Precio v2 y la Tarea 5 (crea cuentas sim+…@fleter.test: pedir permiso) !high
  docs/CAMBIOS-BACK-13-11.md
- [ ] Login en producción: agregar fleter.com.ar (y www) a los dominios autorizados de Firebase (fletes-8faba → Authentication → Settings) !high
  Hoy solo están localhost y los de firebaseapp/web.app: "Entrar con Google" falla en fleter.com.ar (auth/unauthorized-domain)
- [ ] Probar fleter.com.ar contra el backend de producción (login, registro, viaje): el cambio del 15-12 no se abrió en un navegador !high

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
- [x] Rediseño de la web de la PyME (12-2026): encabezado, 9 pantallas, permisos, suscripción, analytics del back y borrar cuenta, recorrido en MOCK
- [x] Producción apunta al backend de PRODUCTION (15-12): NEXT_PUBLIC_API_URL de Vercel (production) = nombre-proyecto-back-production.up.railway.app y redeploy. Preview sigue en staging
- [x] Deploy a producción del 15-12 (main cb4aa68, registro que entra directo) con la CLI: fleter.com.ar
- [x] Registro de PyME que entra directo (14-12): cuenta en Firebase desde el front + `registro-cliente` con token; registro con Google; pantalla `/completar-registro` (docs/CAMBIOS-REGISTRO-14-12.md)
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

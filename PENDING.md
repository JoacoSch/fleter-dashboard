---
project: Fleter dashboard
status: active        # active | paused | done
updated: 2026-11-02
---

<!-- Antes de tomar algo de acá, leer OPEN.md: lo que toca una decisión ABIERTA no se implementa. -->

## Now
- [ ] Mandar `motivo` al backend cuando exista (hoy la web lo pide y muestra "todavía no se guarda")
  docs/PEDIDO-BACKEND-20-10.md

## Next
- [ ] Facturación: mostrar la liquidación del backend en lugar del total informativo, cuando cierre D3
- [ ] Pedir foto de la licencia del conductor para verificarla !low
- [ ] Endurecer contra XSS: el idToken de Firebase vive en JS y viaja como Bearer, así que un XSS lo puede leer
  Agregar Content-Security-Policy (el script inline del tema en app/layout.tsx necesita nonce o hash),
  revisar que ningún dato del usuario se renderice como HTML, y evaluar pasar las llamadas por Next con la cookie httpOnly
- [ ] Endurecer contra CSRF: la cookie `token` es sameSite=lax (app/api/auth/cookie/route.ts)
  Revisar los Route Handlers que cambian estado (POST/DELETE /api/auth/cookie): chequear Origin o usar sameSite=strict

## Blocked
- [ ] D1 segmento, D2 precio y D3 cobro: abiertas hasta tener datos de clientes y facturas (OPEN.md)
- [ ] Peso, pallets y capacidad del vehículo: esperan campos nuevos del backend (context/tasks/pendiente.md)
- [ ] Registro de usuarios no atómico, deja cuentas huérfanas: lo arregla el backend (context/tasks/pendiente.md)
- [ ] Pedido del 20-10: sacar condiciones especiales, motivo y carga obligatorios, licencia opcional (docs/PEDIDO-BACKEND-20-10.md)

## Done
- [x] Sacar del repo los builds `.next-vfy-*` commiteados por error; ignorados en git y eslint
- [x] e2e (auth + cliente) corrido en verde con la landing v2 mergeada a main
- [x] El modelo nuevo (PyME, choferes, viaje interno) funciona contra el backend real
- [x] Finalizar viaje (Paso 3) probado contra staging con ubicación simulada: script + colección Postman (scripts/postman/README.md)
- [x] Comentarios del 19-10: mensajes, selector, mapa en el formulario, sin condiciones
- [x] Pasada de espaciado y espacio vacío del layout
- [x] Pasos 3 y 4: contrato, pendientes al back y CAMBIOS-PASO-3-4

# Probar "finalizar viaje" sin front

Dos formas de recorrer un viaje de PyME de punta a punta contra staging, simulando
la ubicación del chofer. Las dos crean sus propias cuentas (`sim+...@fleter.test`):
no hace falta token ni loguearse en ninguna app.

Lo que verifican (Paso 3): **confirmar la última parada deja el viaje en
`DESCARGANDO`; recién `POST /api/choferes/viajes/:id/salir` de la última lo pasa a
`FINALIZADO`** (con `precio_real`, `remito_url`, `estimado` y `real`).

## 1. Postman

1. Postman → **Import** → `fleter-finalizar-viaje.postman_collection.json`.
2. En la colección → pestaña **Variables** → `firebase_api_key` = la
   `NEXT_PUBLIC_FIREBASE_API_KEY` del front. `base_url` ya apunta a staging.
3. Clic derecho en la colección → **Run collection** → Run. Corre en orden:
   - `0. Armado`: registra PyME y chofer, crea la PyME, vincula al chofer con un
     código, registra un vehículo, crea un viaje de 3 paradas y lo confirma.
   - `1. Recorrido`: iniciar → salir → confirmar → … → salir de la última. Cada
     request tiene tests (status, estado, mensaje de error).

La **ubicación simulada** va en el body de `iniciar` y `confirmar-parada`, sacada de
las variables `pN_lat_cerca` (~20 m de la parada, adentro del radio) y
`pN_lat_lejos` (~1,1 km, afuera). Para probar otro punto, cambiá esas variables.

El viaje se crea con 60 min de anticipación (el mínimo) y la ventana de inicio abre
60 min antes, así que "Iniciar en el origen" puede dar `400 ... a partir de las
HH:MM` los primeros ~30 s: en el Runner se reintenta solo cada 10 s. Si lo mandás a
mano, esperá y volvé a mandarlo.

Por terminal, lo mismo:

```bash
npx newman run scripts/postman/fleter-finalizar-viaje.postman_collection.json \
  --env-var "firebase_api_key=<NEXT_PUBLIC_FIREBASE_API_KEY>"
```

## 2. Script con GPS por socket

Una colección de Postman no puede emitir `conductor:ubicacion` por socket.io. El
script sí: además de todo lo anterior, manda pings de GPS entre parada y parada y
escucha los eventos que recibe la PyME (`viaje:finalizado`, `estado_cambiado`,
`mapa:actualizar`, …).

```bash
node scripts/sim-finalizar-viaje.mjs        # lee la API key de .env.local
FLETER_API=http://localhost:3001 node scripts/sim-finalizar-viaje.mjs
```

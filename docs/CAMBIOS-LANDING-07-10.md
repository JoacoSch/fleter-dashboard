# Landing — hero con video de arranque + mapa cenital 3D (07-10)

Rama: `feat/landing-hero-hyperframes`. El hero **arranca con un loop de video renderizado con HyperFrames**
y, al scrollear, cruza a la **escena 3D que sube a la vista cenital del mapa** (la de `main`, que se
conserva). Se reemplaza sólo la persecución inicial del camión. Suma además una capa de "vida"
(grano y brillo en cards).

## Por qué
El arranque con el camión low-poly (`three/HeroScene.tsx`) se veía "de juego". Se probó video
generativo (Kling) con tres puntos de vista y no cerró: demasiado cinematográfico, desde atrás,
con marca de agua y 4-9 MB. Se eligió un arranque **de producto**: mapa nocturno con rutas y camiones.
La vista cenital 3D al scrollear gustó y se mantiene.

## Qué cambió
- **Hero:** `HeroVideo.tsx` (nuevo) + `Hero.tsx` + `hero.css`. Sticky de **320vh** (igual que antes).
  El video está encima de la escena 3D y se desvanece entre `--p` 0,30 y 0,50 mientras entra el canvas;
  el copy se desvanece primero, y la card del viaje (ahora **arriba a la derecha**, ya no se pisa con la
  ruta) y el eslogan aparecen en la fase mapa (`--p` > 0,66).
- **3D:** `components/landing/three/` y sus dependencias (`three`, r3f, drei) **se conservan**.
- **Video:** fuente en `videos/hero-loop/index.html` (HTML + GSAP, determinista, 1920×1080, 12 s,
  **loop exacto**: el cuadro 0 y el 12 son idénticos). Sin texto en el video; los chips son HTML.
  Salidas en `public/landing/`: `hero-loop.webm` (0,66 MB), `hero-loop.mp4` (1,3 MB),
  `hero-loop-720.mp4` (0,56 MB, móvil), `hero-poster.jpg` (63 KB).
- **Comportamiento:** `prefers-reduced-motion` → sólo póster; móvil (≤720px) → versión 720p;
  el video se pausa fuera de pantalla.
- **Capa de vida** (`styles/landing/fx.css`, `fx/CardGlow.tsx`): grano estático y brillo naranja que
  sigue al cursor en las cards de Producto y Funciones. Con reduced-motion o sin mouse se apagan.
  (Se probó una barra de progreso de scroll en el nav y se quitó.)

## Dos arreglos que no eran del hero
- **`proxy.ts`:** el matcher no exceptuaba `mp4`/`webm`, así que un visitante sin sesión recibía
  un 307 a `/login` en vez del video. Ahora se exceptúan (las rutas privadas siguen protegidas).
- **`.gitignore` / `.vercelignore`:** ambos ignoraban `*.mp4`; el deploy por CLI habría dejado
  afuera los MP4 del hero. Se agregó `!public/landing/*.mp4` y se excluye `videos/` del deploy.

## Cómo regenerar el video
```bash
cd videos/hero-loop
npx hyperframes check && npx hyperframes render -q looks -o /tmp/hero-master.mp4
ffmpeg -y -i /tmp/hero-master.mp4 -an -c:v libx264 -preset slow -crf 27 -pix_fmt yuv420p -movflags +faststart ../../public/landing/hero-loop.mp4
ffmpeg -y -i /tmp/hero-master.mp4 -an -vf scale=1280:720 -c:v libx264 -preset slow -crf 28 -pix_fmt yuv420p -movflags +faststart ../../public/landing/hero-loop-720.mp4
ffmpeg -y -i /tmp/hero-master.mp4 -an -c:v libvpx-vp9 -b:v 0 -crf 37 -row-mt 1 -deadline good -cpu-used 2 ../../public/landing/hero-loop.webm
ffmpeg -y -i /tmp/hero-master.mp4 -frames:v 1 -vf scale=1920:-1 -q:v 4 ../../public/landing/hero-poster.jpg
```
La paleta, las rutas y la velocidad de los camiones están al principio del `<script>`.

## Sin verificar
- **Reproducción del video en un navegador visible.** En la verificación (Chrome automatizado, pestaña
  `hidden`) Chrome no decodifica media, ni siquiera un blob en memoria. Se verificó que los archivos
  son válidos (`ffprobe`), que se sirven con el tipo correcto y sin sesión, y el póster y el scroll.
- Móvil real, Lighthouse y FPS (ya estaban pendientes).
- El canvas 3D se renderiza (invisible) durante el primer 30 % del scroll: si pesa en celulares, pausarlo ahí.
- El doc `docs/landing-video-prompts.md` queda como registro del intento con video generativo.

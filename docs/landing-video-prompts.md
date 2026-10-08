# Prompts de video — hero de la landing

> **Estado (07-10): en pausa.** Se probaron planos con Kling (gratis) y no cerraron para una web. El hero usa
> hoy un loop renderizado con HyperFrames (`videos/hero-loop`, ver `CAMBIOS-LANDING-07-10.md`). Se conserva como registro.

Un solo clip hero. Presupuesto total: **5 USD máx.**, con checkpoint antes de cada gasto (ver el plan).
Los prompts van en inglés porque los modelos responden mejor; las notas, en castellano.

## Reglas para todos los planos
- Sin texto legible, logos ni patentes (los modelos los deforman): el logo de Fleter se agrega en post.
- Sin personas en primer plano ni rostros.
- Paleta: negros cálidos (`#0b0a08`), un solo acento naranja (`#e85d2a`) y crema. Nada de azul frío ni teal.
- 16:9, 5 s, cámara estable (los movimientos bruscos rompen la física de las ruedas).
- Camión: furgón de caja blanca, mediano, sin marca. Es el protagonista, tiene que verse igual en todos los intentos.

## Frame ancla (imagen) — se genera primero
```
Cinematic photograph, white medium box truck driving on a wide Argentine highway at dawn,
low sun on the horizon glowing deep orange, warm dark sky, long soft shadows, light haze,
shot from behind and slightly above, 35mm lens, shallow depth of field, realistic reflections
on the cargo box, no text, no logos, no license plate readable, photoreal, film grain
```

## Opciones de plano (elegir una en el prototipo gratis)

### A — Autopista al amanecer (recomendado: conecta con la fase "persecución → mapa")
```
Smooth tracking shot following a white box truck on an empty highway at dawn, camera behind
and slightly above, truck moves steadily forward, orange sunrise on the horizon, light haze,
wheels rotating naturally, subtle camera sway, warm cinematic color grade, photoreal,
no text, no logos
```

### B — Depósito
```
Slow push-in on a white box truck parked at a warehouse loading dock at golden hour,
rear doors open, warm light spilling from inside, dust particles in the air, a forklift
moving pallets in the background out of focus, photoreal, cinematic, no text, no logos
```

### C — Camión con carga, lateral
```
Side tracking shot of a white box truck driving along an industrial road at sunset,
long orange light across the cargo box, motion blur on the background, wheels spinning
realistically, photoreal, cinematic, shallow depth of field, no text, no logos
```

## v2 — web-first (después del primer intento con A)
El plano A salió muy bien hecho pero **demasiado cinematográfico para una web**: cielo naranja-dorado, campo con neblina, paisaje que no es AMBA, mucho color y detalle. Pelea con el fondo `#0b0a08`, con el único naranja de marca y con el texto del hero. Además trae marca de agua (plan gratis), audio y pesa 9 MB por 5 s. Un grading oscuro lo vuelve barroso y el camión queda en silueta: hay que regenerar.

Criterios para que un video funcione de fondo de página:
- **Casi monocromo:** negro, naranja cálido y blanco roto. Sin cielo de atardecer ni paisaje.
- **Espacio para el texto:** camión en el tercio derecho, tercio izquierdo oscuro y vacío (el copy del hero va a la izquierda).
- **Cámara quieta o a velocidad constante:** sin balanceo ni drone. Si no, distrae del título.
- **Que loopee:** un movimiento rítmico (luminarias que pasan a intervalos regulares) permite un corte casi invisible.
- **Liviano:** sin audio, ≤ 2 MB codificado, poco detalle fino en el fondo.

### D — Autopista industrial de noche (recomendado)
```
Locked-off camera low behind a white box truck driving at a constant speed on a wide
industrial highway at night. Dark asphalt, evenly spaced orange sodium street lamps passing
overhead create a steady rhythm of warm light. The truck is in the right third of the frame,
the left third is empty dark road. Soft red tail lights, faint haze, near-black shadows,
very desaturated: only black, warm orange and off-white. No landscape, no sunset, no sky
detail, no camera shake. Photoreal, understated documentary commercial look,
no text, no logos, no license plate, no audio.
```

### E — Variante en curva/entrada a ciudad (si D sale plano)
```
Locked-off camera at road level, white box truck driving away on a dark urban access road
at night, orange street lights reflecting on wet asphalt, shallow depth of field,
truck in the right third, left half empty, very desaturated palette of black and warm orange,
steady speed, no camera shake, photoreal, no text, no logos, no license plate, no audio.
```

## v3 — punto de vista de perfil / tres cuartos (referencia: terminal-industries.com)
El problema real del plano A es que **la cámara va detrás del camión**: se ve como publicidad de ruta. D y E también eran de atrás, así que quedan **descartados**. La referencia usa **perfil o tres cuartos elevado**, camión casi quieto, dentro de una playa de depósito, con color apagado.

Criterios nuevos:
- **Punto de vista:** lateral o tres cuartos desde arriba. Nunca desde atrás.
- **Camión protagonista pero no a pantalla completa** (ocupa ~35-40 % del ancho, tercio derecho/centro), rodeado de la playa de depósito con muelles y contenedores, no en una ruta. Que se lea el entorno.
- **Color:** marrón cálido apagado y poco contraste, con la parte inferior hundiéndose en negro (acá va el texto y la capa de producto). Sin cielo dramático.
- **Movimiento mínimo:** el camión avanza muy lento o está detenido con el faro encendido; la cámara casi no se mueve.
- **Capa de producto en código, no en el prompt:** grilla de puntos naranja, línea de ruta y chips sobre el video.

### F — Perfil con faro encendido (recomendado)
```
Locked-off side profile of a white semi truck with box trailer slowly rolling forward in an
industrial depot at dusk, truck occupying only about 35 to 40 percent of the frame width with generous surrounding environment,
headlight on casting a soft beam, loading dock bays with dim warm lights and shipping
containers behind, low contrast muted warm brown color grade, the lower third of the frame
falling into near-black, soft haze, photoreal CGI-quality render, no dramatic sky,
no text, no logos, no license plate, no audio.
```

### F-noche — Perfil, depósito de noche con luminarias y neblina (recomendado tras ver D)
D salió con la paleta y la atmósfera correctas (negro, naranja sodio, neblina) pero de atrás. Esta variante conserva ese look con el punto de vista de F.
```
Locked-off side profile of a white box truck slowly rolling forward in an industrial depot
at night, truck occupying only about 35 to 40 percent of the frame width with generous
surrounding environment, loading dock bays and shipping containers in the background,
orange sodium street lamps and light fog, headlight on casting a soft beam on dark wet
asphalt, near-black shadows, very desaturated palette of black, warm orange and off-white,
steady camera, photoreal, no text, no logos, no license plate, no audio.
```

### F-drama — Perfil con contraluz y faros volumétricos (recomendado tras ver F)
F salió con el punto de vista y la composición correctos, pero con luz plana (cielo gris, poco contraste). Probar este mismo plano en Kling y en Runway/Luma/Hailuo y comparar.
```
Locked-off side profile of a white semi truck with box trailer rolling slowly forward
in an industrial depot at dusk, truck occupying about 35 to 40 percent of the frame,
strong rim light from a low sun behind, deep blue-black sky, high contrast, headlights
cutting a volumetric beam through steam and haze, wet asphalt reflecting orange dock lights,
brake lights flaring as it slows, near-black foreground, photoreal cinematic,
no text, no logos, no license plate, no audio.
```

### G — Tres cuartos desde arriba, playa de maniobras
```
High angle three-quarter view of a white semi truck with box trailer slowly turning in a
logistics yard at dusk, dock bays and shipping containers around it, warm dusty brown and
muted amber tones, soft low-contrast light, very slow camera drift, photoreal CGI-quality
render, clean composition with open dark space on the left, no text, no logos,
no license plate, no audio.
```

### H — Perfil en movimiento, contraluz suave
```
Side tracking shot at truck height following a white semi truck with box trailer at a slow
constant speed along a depot access road, low warm backlight, long soft shadows on dark
asphalt, headlight beam visible, muted brown-orange palette, near-black foreground,
steady camera, photoreal, no text, no logos, no license plate, no audio.
```

## Escalera de gasto
1. **Gratis:** probar A, B o C en Kling web / Hugging Face (marca de agua, sólo para decidir).
2. **~0,30 USD:** frame ancla en fal (5-8 imágenes). Se elige una.
3. **~1 USD:** 2-3 clips con Kling 2.5 Turbo Pro desde ese frame.
4. **~2-3 USD:** clip final con modelo premium, sólo si una prueba convenció.

Precios de guías de terceros: confirmar en la página de cada modelo antes de generar.

# Landing de Fleter — research, auditoría y recomendación

> 21-10-2026 · rama `feat/tomas` · **no se tocó código de la landing**.
> Evidencia visual en [`docs/landing-research/`](./landing-research/) (capturas de producción y de referentes).

---

## Resumen ejecutivo

**Recomendación: quedarnos con la landing actual y ajustarla (opción A), no rediseñarla.**
La base es buena: el titular es específico, el problema está contado en palabras del
cliente, la marca se distingue de la competencia LATAM y el código es prolijo. Lo que
falla no es el diseño: es que **el camino de conversión no funciona** y que **el copy
promete cosas que el producto no tiene**. Un rediseño no arregla ninguna de las dos, y
cuesta entre 3 y 5 veces más.

Los cinco hallazgos que mandan:

1. **El CTA no convierte.** Los tres botones "Empezar" abren `/contacto` en otra pestaña,
   y ahí hay un formulario-maqueta: el visitante completa tres campos y recién al enviar
   le avisamos que "todavía no podemos recibir mensajes desde acá". Perdemos el lead
   después de que hizo el esfuerzo. Es el problema más caro de la página.
2. **El copy promete funciones que no existen o que contradicen decisiones tomadas.**
   "Conductores verificados" es el marketplace dormido (D4). "Condiciones de carga" con
   peso y pallets se sacó del producto el 20-10, y esos campos no existen (D2). Los modos
   de facturación dependen de D3, que está ABIERTA. La foto del remito es el corazón del
   "Cómo funciona", de una métrica y del FAQ, y no está en el contrato del backend (D5).
   "Empresas cliente" y "exportar" sólo existen en la landing. **Cambiar este copy es una
   decisión de producto: no lo toco sin tu OK** (regla de `OPEN.md`).
3. **Hay 10 pantallas de scroll antes de ver el producto.** La sección "Producto"
   arranca en la pantalla 10,6 (escritorio) y 10,8 (celular), en una página de 18. Son
   tres secciones *sticky* que secuestran el scroll: hero 320vh, problema 260vh y cómo
   funciona 480vh. NN/g mide que el 74 % del tiempo de lectura se va en las dos
   primeras pantallas, y que el scrolljacking desorienta, sobre todo en celular.
4. **No hay ninguna prueba social.** Ningún logo, testimonio, cifra de clientes ni cara
   del equipo. 10 de los 11 referentes muestran al menos una de esas pruebas en la
   home. "Métricas" imita ese bloque con datos del producto ("1", "0", "1 foto",
   "7 días") que se animan como estadísticas.
5. **En celular, la propuesta de valor no se lee en los primeros segundos.** A los 3 s
   de cargar, el titular todavía no apareció ([captura 08](./landing-research/08-mobile-hero-a-los-3s.jpg)).

**Cambios priorizados (detalle en la Fase 4):** (1) que el contacto funcione, con
WhatsApp como canal secundario; (2) una pasada de honestidad al copy; (3) acortar el
scroll secuestrado a menos de la mitad; (4) cambiar "Métricas" por un bloque de prueba
honesta; (5) capturas reales del panel; (6) SEO básico; (7) peso de JavaScript.
Estimado: **3 a 5 días de trabajo**, más las respuestas a seis preguntas de negocio
(al final).

---

## Contexto y supuestos

### Qué es Fleter (verificado en el repo)

Fleter le administra los fletes a una PyME: la PyME suma a sus choferes con un código de
invitación, les **asigna los viajes directo** y Fleter se ocupa del seguimiento, la
documentación y la liquidación (`CLAUDE.md`, `OPEN.md` → D4). El marketplace está dormido
(`lib/flags.ts`). Stack de la landing: Next.js 16 + React 19, CSS propio con prefijo
`lp-`, `three` + `@react-three/fiber` + `drei` para el 3D, `gsap` (ScrollTrigger) y
`lenis` para el scroll (`docs/CAMBIOS-LANDING-24-09.md`).

### La landing actual

`app/(marketing)/page.tsx` compone diez secciones: Hero → Problema → Cómo funciona →
Producto → Plataforma → Funciones → Métricas → Empezar → FAQ → Cierre. El hero arranca
con un loop de video (HyperFrames) y cruza a una escena 3D cenital
(`docs/CAMBIOS-LANDING-07-10.md`). Producción: `fleter.com.ar` y `fleter-mu.vercel.app`.

### Supuestos (no están en el repo: confirmalos)

| # | Supuesto | De dónde sale |
|---|---|---|
| S1 | **Público:** dueño, gerente de operaciones o administrativo de una PyME industrial del AMBA, con 2 a 15 choferes propios habituales. | `OPEN.md` → D1 (ABIERTA), eyebrow del hero, FAQ "¿Sirve si trabajo con 2 o 3 conductores?" |
| S2 | **Conversión principal:** una entrevista comercial (lead), no un alta autoservicio. | El onboarding empieza por una entrevista (`Onboarding.tsx`, `CoreFeatures.tsx`); la facturación "se configura en una entrevista". |
| S3 | **Etapa:** sin clientes que se puedan nombrar todavía. | No hay logos, testimonios ni casos en el repo; `ESTADO-REAL.md` dice que nada se verificó contra el backend real. |
| S4 | **Tráfico:** mayormente celular, llegando por WhatsApp, LinkedIn o un link directo, no por búsqueda. | Inferido del segmento y de la etapa. **No hay analytics** en la landing para comprobarlo. |
| S5 | **El canal natural del segmento es WhatsApp.** | WhatsApp llega al 93 % de la audiencia online argentina ([Statista](https://www.statista.com/statistics/1313074/social-networks-penetration-argentina)) y el propio Problema de la landing lo nombra. |

---

## Fase 1 — Qué funciona hoy en una landing

### Principios con evidencia

| Principio | Evidencia | Qué implica para Fleter |
|---|---|---|
| **Lo importante va en las dos primeras pantallas.** | 57 % del tiempo de lectura se pasa arriba del pliegue y 74 % en las dos primeras pantallas ([NN/g, 2018](https://www.nngroup.com/articles/scrolling-and-attention/)). | Producto, prueba y CTA no pueden empezar en la pantalla 10. |
| **El scrolljacking cuesta caro.** | Desorienta a la mayoría de los usuarios y molesta sobre todo a los que buscan algo concreto (compradores). Es peor en celular. Sólo se tolera si es corto, va debajo del pliegue y alterna con scroll normal ([NN/g, Scrolljacking 101](https://www.nngroup.com/articles/scrolljacking-101/)). | Los tres sticky que suman 10,6vh deberían quedar en uno o dos cortos. |
| **El copy simple y corto convierte más.** | Las páginas escritas en lenguaje simple convierten 11,1 % contra 5,3 % del lenguaje profesional; el largo del texto correlaciona en negativo con la conversión (−18,6 %). Mediana general: 6,6 % (41 mil landings, [Unbounce 2024](https://unbounce.com/conversion-benchmark-report/)). | El copy de Fleter ya es corto y simple: conservarlo. El problema es el largo de la página, no el de las frases. |
| **La prueba social de pares pesa más que cualquier afirmación.** | Las guías B2B coinciden en que pesa más cuando es del mismo rubro ([Genesys Growth](https://genesysgrowth.com/blog/designing-b2b-saas-landing-pages), [Sproutworth](https://www.sproutworth.com/b2b-landing-page-examples/)). Son fuentes de agencia, no estudios. | Aunque no haya clientes, hay pruebas honestas posibles: el equipo, un piloto o el "antes/después". |
| **Un CTA principal claro y un formulario corto.** | Cinco campos o menos; un CTA con contraste ([Genesys Growth](https://genesysgrowth.com/blog/components-b2b-saas-landing-pages)). | Fleter ya tiene un solo CTA y tres campos. Falta que el CTA diga lo que pasa y que el formulario funcione. |
| **Core Web Vitals.** | Bueno = LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1, medidos en el percentil 75 y por separado en celular ([web.dev](https://web.dev/articles/vitals)). | Nunca se midió la landing (pendiente desde el 24-09). |

### Referentes analizados (11)

Elegidos por rubro (gestión de flota, despacho y TMS), por etapa (de startup a
consolidada) y por región (4 de LATAM). Su estructura se extrajo del texto de cada página
y se miró el hero en el navegador cuando cargó (capturas: [Avancargo](./landing-research/ref-avancargo.jpg),
[Drivin](./landing-research/ref-drivin.jpg), [Jobber](./landing-research/ref-jobber.jpg); Spoke y Routific
no terminaron de renderizar en el navegador de la sesión).

| Referente | Qué es | Qué hace bien | Patrón de diseño / copy | CTA | Qué podemos adoptar |
|---|---|---|---|---|---|
| **Avancargo** 🇦🇷 | LogTech argentina: TMS, torre de control, 3PL | Voseo rioplatense en todo el sitio ("Conocé", "Contanos"); barra de cifras arriba (125 mil camiones, 2 mil dadores); 18 logos | Corporativo: foto de camión, cards numeradas, premios (B Corp, PyME La Nación) | "Hablar con un especialista" + "Ver soluciones" | El voseo ya lo tenemos. El bloque "Hablemos de tu operación" es el mismo pedido que el nuestro, pero integrado en la página, sin mandar a otra. |
| **Drivin** 🇨🇱 | TMS para LATAM (ahora de Descartes) | Mockups reales del producto en laptop y celular en el hero; testimonios con nombre (Nestlé, Bimbo); botón flotante de WhatsApp | Hero producto-primero + logos + módulos + cifras "hasta X %" | "Agendar demo" + WhatsApp | **WhatsApp como canal secundario.** El producto real en el hero. |
| **DispatchTrack / Beetrack** 🇨🇱 | Última milla | Pregunta del cliente en su voz ("¿dónde está mi pedido?"); casos con métrica (de 55 % a 99 %); método en 4 pasos | Consultivo: diagnosticamos → diseñamos → implementamos → optimizamos | "Solicitar demostración" + "Conversemos" (WhatsApp) | Nuestro Problema ya hace lo de la pregunta en su voz, y mejor. Adoptar el **WhatsApp junto al CTA formal**. |
| **SimpliRoute** 🇨🇱 | Ruteo y TMS, 20+ países | Bloque del fundador; entrada aparte para flotas chicas con prueba gratis | Hero con IA + logos + muchas soluciones | "Conversemos" + "Prueba SimpliRoute" | **Cara del equipo** como prueba en etapa temprana. Ojo, aprendizaje inverso: tiene *lorem ipsum* y contadores en "0" en producción: la prueba falsa o vacía resta más que no tenerla. |
| **Onfleet** 🇺🇸 | Despacho de última milla | Comparación "Old way vs Onfleet way" (8 dolores contra 8 funciones); calificaciones de tiendas en el hero | Hero + premios + cifras + pestañas de funciones | "Talk to a delivery expert" + "Start free trial" | **El antes/después**: encaja con nuestras tres preguntas del Problema y no necesita clientes. |
| **Routific** 🇨🇦 | Ruteo para negocios en crecimiento | Copy pensado para el chofer ("rutas en las que tus choferes confían"); cada función va acompañada de un testimonio | Ritmo función + cita, repetido | "Start free trial" + "Book a demo" | Hablarle también al miedo del dueño: "¿mis choferes lo van a usar?". Nuestro FAQ lo toca; podría subir. |
| **Spoke Dispatch** 🇺🇸 | Despacho para couriers | Email en el hero ("Free trial · Onboard in 5 minutes"); diagrama de los cuatro actores (clientes, despachantes, choferes, destinatarios); FAQ de seis preguntas | Verbos como eyebrow: Plan / Manage / Delight / Scale | Campo de email + "Get started"; "Talk to sales" | El **diagrama de actores** es lo que intenta nuestra "Plataforma", pero explicado. El **formulario dentro de la página**. |
| **Jobber** 🇺🇸 | Gestión para PyMEs de servicios | Capturas reales de la app; fotos y nombres de clientes reales en el hero; "No credit card required" junto a cada CTA | Pilares con titular + cifra + testimonio | "Start Free Trial" + "Find Your Plan" | Es el mejor análogo de **PyME no técnica**: capturas reales y microcopy que baja el riesgo junto al botón. |
| **Samsara** 🇺🇸 | Plataforma de flota (enterprise) | Un solo concepto repetido ("Operator grade"); casos con cifra en el titular | Titulares en dos frases cortas con punto, igual que los nuestros | "Check our prices" + "See a demo" | Valida nuestro estilo de titulares. Su escala (20 logos) no es comparable. |
| **Motive** 🇺🇸 | Flota y seguridad con IA | Formulario con tamaño de flota en rangos (1-9…1000+), que segmenta sin preguntar de más | Plataforma con siete módulos | "Get started" + "Watch demo" | Un campo "¿Cuántos choferes tenés?" en rangos: **califica el lead** y alimenta D1. |
| **Nuvocargo** 🇲🇽🇺🇸 | Fletes US-MX con IA | **Piloto sin riesgo**: "empezá con 10 cargas" y un cronograma Hoy / Esta semana / Día 14 | Oferta primero, cronograma, cifras | "See AI in action on your freight" | El cronograma de piloto se parece a nuestro "Empezar es lo más fácil". Si existiera una oferta de piloto, sería el CTA más fuerte posible (opción C). |

### Patrones que se repiten (sobre los 11)

| Patrón | Cuántos lo usan | Fleter hoy |
|---|---|---|
| Dos CTA: uno principal y uno de menor compromiso | 11/11 | Uno solo ("Empezar"); "Contacto" lleva al mismo lugar |
| Prueba social en la home (logos, testimonios, calificaciones o cifras de clientes) | 10/11 | **No** |
| Logos de clientes en o cerca del hero | 7/11 | No |
| Imagen del producto real (captura o mockup fiel) | al menos 6/11 | No: dibujos CSS abstractos |
| WhatsApp como canal (sólo LATAM) | 2/4 de LATAM | No, aunque el Problema lo nombra |
| Precios publicados en la home | 0/11 (5 enlazan a /pricing) | No: coincide con el mercado |
| FAQ en la home | 1/11 (Spoke) | **Sí**: es una ventaja |
| Secciones sticky de varias pantallas | No lo detectamos en ninguno | 3 secciones, 10,6 pantallas |

Conclusión de la fase: **nuestra estructura de secciones está bien alineada con el
mercado** (problema → cómo funciona → producto → FAQ → cierre). Lo que nos separa de los
referentes es la prueba, la imagen real del producto, el segundo canal de contacto y el
tiempo que tarda el visitante en llegar a cada cosa.

---

## Fase 2 — Auditoría de la landing actual

Medido en producción el 21-10 desde el navegador de la sesión (1024×768 y 375×812).
No es Lighthouse: los tiempos dependen de la conexión.

### Qué conservar

| Qué | Evidencia |
|---|---|
| **El titular.** "Tus conductores de siempre. Sin el trabajo de siempre." le habla justo al modelo de flota propia (D4) y no promete un marketplace. | `Hero.tsx:35-40`, [captura 01](./landing-research/01-desktop-hero.jpg) |
| **La bajada.** "Fleter pide, sigue, confirma y factura cada viaje de tu empresa" dice qué hace en una línea. | `Hero.tsx:41-44` |
| **El problema en la voz del cliente.** "¿Dónde está el camión? ¿Se entregó? ¿Cuánto le debo?" es mejor que lo que hace cualquier referente (DispatchTrack es el único que se acerca). | `Problema.tsx`, [captura 03](./landing-research/03-desktop-problema.jpg) |
| **El voseo y el tono.** Frases cortas y simples: lo que Unbounce asocia con más conversión. | Todo el copy |
| **Un solo CTA principal, siempre igual.** | `EmpezarButton.tsx` |
| **El FAQ responde objeciones reales** (choferes que no usan apps, flotas de 2 o 3). Sólo 1 de 11 referentes tiene FAQ. | `Faq.tsx` |
| **La honestidad que ya tiene:** "En desarrollo" en la foto del remito, "Informativo" en el comprobante, sin cifras de clientes inventadas. | `ComoFunciona.tsx:77`, `CoreFeatures.tsx:52` |
| **La marca.** Oscuro, naranja `#E85D2A` y tipografía display: se distingue de los referentes LATAM, que se ven corporativos e intercambiables. | [Capturas](./landing-research/) |
| **La calidad técnica.** `prefers-reduced-motion` en video, 3D y scroll; póster si no hay WebGL; video de 720p en celular; pausa fuera de pantalla; secciones de servidor; `details` nativo; inputs de 16px (sin zoom en iOS); sin scroll horizontal en 375px. | `HeroVideo.tsx`, `HeroCanvas.tsx`, `SmoothScroll.tsx`, `contact.css:25` |

### Qué corregir

Severidad: **P0** pierde clientes o compromete la confianza · **P1** baja la conversión ·
**P2** higiene.

| # | Sev. | Problema | Evidencia |
|---|---|---|---|
| 1 | **P0** | **El formulario de contacto no envía.** Es una maqueta: al enviar muestra "Todavía no podemos recibir mensajes desde acá. Escribinos a…". El visitante ya escribió su email, su teléfono y un mensaje, y se pierden. El mail sí existe (`contacto@fleter.com.ar` tiene MX de Zoho). | `ContactForm.tsx:7`, `:66-71` |
| 2 | **P0** | **El CTA abre otra pestaña y su nombre no dice lo que pasa.** "Empezar" sugiere un alta, pero lleva a un formulario de contacto, en `target="_blank"`. | `EmpezarButton.tsx:34-36` |
| 3 | **P0** | **El copy promete cosas que el producto no tiene** (ver la tabla que sigue). | `Funciones.tsx`, `CoreFeatures.tsx`, `ComoFunciona.tsx`, `Metricas.tsx`, `Faq.tsx` |
| 4 | **P1** | **Scroll secuestrado:** hero 320vh (280 en celular) + problema 260vh (320 en celular) + cómo funciona 480vh. "Producto" empieza en la pantalla 10,6; la página mide 17,8 pantallas en escritorio y 18,8 en celular. Encima, Lenis cambia la sensación del scroll en toda la página. | `hero.css:2,95`, `sections.css:2,30,33`, medición en el navegador |
| 5 | **P1** | **El hero tiene una fase sin texto:** a mitad del sticky sólo se ve el mapa ([captura 02](./landing-research/02-desktop-hero-mapa-sin-copy.jpg)). Es una pantalla entera sin información ni CTA. | `docs/CAMBIOS-LANDING-07-10.md` (el copy se desvanece en `--p` 0,30) |
| 6 | **P1** | **En celular el titular tarda en aparecer:** a los 3 s de cargar, sólo se adivina "TUS" ([captura 08](./landing-research/08-mobile-hero-a-los-3s.jpg)); el estado final es correcto ([captura 09](./landing-research/09-mobile-hero.jpg)). La prueba de los 5 segundos falla en el dispositivo más probable (S4). | Capturas 08 y 09 |
| 7 | **P1** | **Cero prueba social**, y "Métricas" la simula: "1", "0", "1 foto" y "7 días" con animación de contador. Dos de las cuatro dependen de cosas sin verificar (la foto del remito y los 7 días). | `Metricas.tsx`, [captura 06](./landing-research/06-desktop-metricas.jpg) |
| 8 | **P1** | **No hay ninguna captura real del producto.** El panel existe (`/panel`), pero Producto y Plataforma usan dibujos CSS abstractos. | `CoreFeatures.tsx`, `Plataforma.tsx`, [captura 05](./landing-research/05-desktop-producto.jpg) |
| 9 | **P1** | **Un solo canal de contacto.** No hay WhatsApp, que es el canal del segmento y la competencia LATAM ofrece. | Patrones de la Fase 1 |
| 10 | **P2** | **SEO:** `robots.txt` y `sitemap.xml` devuelven **307 al login** (el proxy los protege). La misma landing se sirve en dos dominios sin `canonical`. No hay datos estructurados (JSON-LD). Título, descripción, `lang` e imagen social están bien. | `curl` a `fleter.com.ar/robots.txt` y `/sitemap.xml`; `proxy.ts` |
| 11 | **P2** | **Peso:** ~730 KB de JavaScript transferidos y ~1,46 MB en total; `load` en ~3 s (escritorio). El layout raíz monta `GoogleMapsProvider` y `AuthProvider` también en la landing, que no los usa. El canvas 3D renderiza invisible durante el primer 30 % del hero. Nunca se corrió Lighthouse. | `app/layout.tsx`, `performance` del navegador, `CAMBIOS-LANDING-07-10.md` |
| 12 | **P2** | **Accesibilidad (a verificar):** Funciones usa `role="tablist"` sin navegación con flechas ni `aria-controls`. Los pasos de "Cómo funciona" esconden su texto (`opacity: 0`) hasta que el scroll los activa. El contraste del microcopy gris ("Funcionando en una semana") no se midió. | `Funciones.tsx:30-41`, `sections.css:41` |
| 13 | **P2** | **11 chips de funciones** son una lista de características; varias son las del punto 3. | `Funciones.tsx` |

#### Detalle del punto 3: promesas contra el estado del producto

| Lo que dice la landing | Dónde | Estado real | Fuente |
|---|---|---|---|
| "Conductores verificados: cuando tu flota no alcanza, sumás conductores verificados" | `Funciones.tsx:17` | Marketplace **dormido**, oculto tras un flag | `OPEN.md` → D4, `lib/flags.ts` |
| "Condiciones de carga: peso, volumen, pallets…" y "12 pallets · 4.200 kg" en el mockup | `Funciones.tsx:14`, `ComoFunciona.tsx:38` | Las condiciones especiales **se sacaron del producto el 20-10**; peso y pallets no existen en la API | `docs/CAMBIOS-UX-20-10.md`, `OPEN.md` → D2 |
| "Facturá por viaje, quincena, mes o kilómetro. Fleter se adapta a la tuya", "Un solo lugar para… facturación" | `CoreFeatures.tsx:55-58`, `Metricas.tsx:5`, `Faq.tsx` | El cobro y la liquidación están **ABIERTOS**; `/facturacion` es una lista informativa | `OPEN.md` → D3 |
| La foto del remito como paso 4, función, métrica ("1 foto") y respuesta del FAQ | `ComoFunciona.tsx:8`, `Funciones.tsx:8`, `Metricas.tsx:7`, `Faq.tsx` | **No está en el contrato del backend**; sólo un lugar dice "En desarrollo" | `OPEN.md` → D5 |
| "Funcionando en una semana" / "7 días" | `Hero.tsx:47`, `Metricas.tsx:8`, `Onboarding.tsx` | Sin evidencia: no hay clientes en producción | `ESTADO-REAL.md` |
| "Empresas cliente: viajes ordenados por cada cliente al que le entregás" | `Funciones.tsx:13` | **No existe** en el código fuera de la landing | `grep` en `app/`, `components/`, `lib/` |
| "Registro… para buscar, filtrar o **exportar**" | `Funciones.tsx:16` | No hay exportación | ídem |

Nota: la sesión del 24-09 ya había marcado como inferidos el FAQ, "En desarrollo" y los
datos del mockup (`CAMBIOS-LANDING-24-09.md` → "Lo que se infirió"). El modelo cambió el
09-10 y el 20-10, y la landing no se actualizó.

### Contra los referentes

| Criterio | Fleter | Referentes |
|---|---|---|
| Propuesta de valor en 5 s | Buena en escritorio, tarde en celular | Inmediata (texto estático) |
| Producto a la vista | Pantalla 10,6 y abstracto | Hero o segunda pantalla, real |
| Prueba | Ninguna | 10/11 |
| Canales de contacto | 1, roto | 2 (LATAM: formulario + WhatsApp) |
| Personalidad de marca | **Muy alta** | Media o baja (LATAM sobre todo) |
| FAQ | **Sí** | 1/11 |
| Honestidad del copy | Mezclada (ver punto 3) | Varios con cifras sin fuente (Onfleet, Drivin) y uno con *lorem ipsum* (SimpliRoute) |

---

## Fase 3 — Opciones

### A. Quedarnos y ajustar *(recomendada)*

Misma marca y mismas secciones, con el foco en conversión y honestidad.

- **Estructura:** Hero (sticky corto o sin sticky, copy visible desde el primer cuadro) →
  Problema (estático o con animación corta) → Cómo funciona (≤ 200vh, o pasos
  clickeables) → **Antes / con Fleter** (reemplaza a Métricas) → Producto con **capturas
  reales** → Funciones (6 reales) → Quiénes somos (equipo) → Empezar → FAQ → **Contacto en
  la página** (formulario que envía + WhatsApp) → Cierre.
- **A favor:** conserva lo que funciona y lo que costó (video, marca, código); arregla los
  tres P0; poco riesgo; deja lugar para sumar prueba real cuando exista.
- **En contra:** sigue siendo una página "de autor" y pesada si se queda el 3D; no llega al
  nivel de prueba de los referentes hasta que haya clientes.
- **Esfuerzo:** 3 a 5 días. **Stack:** el mismo; un Route Handler para el formulario y un
  servicio de mail (a definir).
- **Riesgos:** el copy toca D2, D3, D4 y D5 (necesita tu OK); el envío del formulario
  necesita un proveedor de mail.
- **Respaldo:** Onfleet (antes/después), Drivin y DispatchTrack (WhatsApp), Jobber
  (capturas reales y microcopy junto al CTA), SimpliRoute (equipo), NN/g (scroll).

### B. Rediseño completo, conversión directa

Una landing clara y estándar de SaaS B2B, sin 3D ni scroll animado.

- **Estructura:** Hero con captura del panel + formulario corto o WhatsApp → franja de
  confianza → 3 beneficios → cómo funciona en 4 pasos estáticos → antes/después → FAQ →
  CTA final.
- **A favor:** la más clara y la más liviana (se van `three`, r3f, drei, gsap y lenis);
  fácil de mantener y de testear con A/B.
- **En contra:** tira trabajo reciente que gustó (hero del 07-10); se parece a todos los
  competidores; **sin prueba social, una plantilla estándar deja más a la vista que falta.**
- **Esfuerzo:** 1,5 a 2 semanas. **Riesgo:** medio (identidad y retrabajo).
- **Respaldo:** Spoke, Jobber, Routific.

### C. Piloto primero (oferta concreta)

La página se arma alrededor de una oferta: "Probalo con tus choferes durante 2 semanas" (o
N viajes), con un cronograma y un formulario de alta al piloto.

- **Estructura:** Hero con la oferta → para quién es → cronograma del piloto (Hoy /
  Semana 1 / Día 14) → qué incluye → cómo funciona → FAQ del piloto → formulario.
- **A favor:** el CTA más fuerte para una startup sin clientes: baja el riesgo percibido y
  genera los primeros casos para la prueba social.
- **En contra:** **depende de decisiones que no existen**: los términos del piloto, el
  precio (D2 y D3 ABIERTAS) y que el producto funcione de punta a punta contra el backend
  real, cosa que hoy no está verificada (`ESTADO-REAL.md`).
- **Esfuerzo:** 1 semana, una vez definida la oferta. **Riesgo:** alto hoy.
- **Respaldo:** Nuvocargo (piloto de 10 cargas), SimpliRoute (prueba para flotas chicas),
  Spoke ("onboard in 5 minutes").

### D. Producto primero / demo interactiva

Reemplazar el cine (video + 3D) por el producto real en movimiento: clips del panel o una
demo embebida en modo MOCK.

- **Estructura:** Hero con demo → recorrido por pantallas reales (pedir, asignar, seguir,
  entregar) → funciones → FAQ → CTA.
- **A favor:** muestra en lugar de contar; usa el producto que ya existe.
- **En contra:** el producto todavía cambia cada semana (09-10, 16-10, 20-10): los clips
  se desactualizan; mostrar el MOCK como si fuera real tiene el mismo problema de
  honestidad del punto 3.
- **Esfuerzo:** 2 a 3 semanas. **Riesgo:** alto.
- **Respaldo:** Routific, Spoke, Drivin.

---

## Fase 4 — Evaluación y decisión

### Tabla comparativa

Puntaje de 1 a 5 (más es mejor; en *esfuerzo* y *riesgo*, 5 = poco esfuerzo o poco
riesgo). Pesos: claridad 25 %, conversión esperada 25 %, esfuerzo 15 %, mantenibilidad
10 %, coherencia con la marca 10 %, riesgo 15 %.

| Criterio (peso) | Actual | **A. Ajustar** | B. Rediseño | C. Piloto | D. Demo | Referentes* |
|---|---|---|---|---|---|---|
| Claridad (25) | 3 | **4** | 5 | 5 | 4 | 5 |
| Conversión esperada (25) | 1 | **4** | 4 | 5 | 3 | 5 |
| Esfuerzo (15) | 5 | **4** | 2 | 3 | 1 | — |
| Mantenibilidad (10) | 3 | **3** | 5 | 4 | 2 | 4 |
| Coherencia con la marca (10) | 5 | **5** | 3 | 4 | 4 | 3 |
| Riesgo (15) | 2 | **5** | 3 | 2 | 2 | — |
| **Total ponderado** | **2,85** | **4,15** | **3,80** | **4,05** | **2,80** | — |

\* Referentes = el promedio de Spoke, Jobber y Drivin, como vara de lo que se puede
lograr. Sin esfuerzo ni riesgo porque no es una opción nuestra.

Por qué estos puntajes, en corto: la **conversión actual es 1** porque el formulario no
envía. La **claridad actual es 3** porque el titular es bueno pero tarda en celular y el
producto está a 10 pantallas. El **riesgo actual es 2** porque cada visita expone
promesas que no podemos cumplir. **C** puntúa casi igual que A, pero su riesgo depende de
decisiones abiertas.

### Recomendación

**Quedarnos con la landing actual y aplicar la opción A ahora. Dejar la C como siguiente
paso**, cuando existan una oferta de piloto y el producto verificado contra el backend.
A está pensada para que C sea un agregado (una sección y un cambio de CTA), no un
rediseño.

No recomiendo B: el problema de fondo es la falta de prueba y de un contacto que
funcione, no el estilo. Una plantilla estándar lo haría más visible. Tampoco D: el
producto todavía cambia demasiado para filmarlo.

### Cambios priorizados (opción A)

| # | Cambio | Impacto | Esfuerzo | Bloqueado por |
|---|---|---|---|---|
| 1 | **Que el contacto funcione.** El formulario envía (Route Handler + mail) y vive en la propia página; WhatsApp como CTA secundario; sin `target="_blank"`; CTA con lo que pasa ("Agendá una charla" o similar); un campo opcional "¿Cuántos choferes tenés?" en rangos (Motive). Mientras no haya envío: `mailto:` o WhatsApp directo, nunca un formulario que no envía. | Muy alto | S–M | Proveedor de mail y número de WhatsApp (preguntas 2 y 3) |
| 2 | **Pasada de honestidad al copy:** sacar o marcar lo de la tabla del punto 3; Funciones de 11 a ~6 reales; el mockup sin pallets ni kilos. | Muy alto (confianza) | S | **Tu OK** (toca D2, D3, D4 y D5) |
| 3 | **Acortar el scroll secuestrado.** Hero ≤ 150vh y sin fase vacía, con el titular visible desde el primer cuadro en celular; Problema como sección normal; Cómo funciona ≤ 200vh o pasos clickeables. Objetivo: producto antes de la pantalla 4 y la página en ≤ 10 pantallas. | Alto | M | — |
| 4 | **Cambiar "Métricas" por "Antes / con Fleter"** con las tres preguntas del Problema; sumar un bloque "Quiénes somos". Cuando haya un piloto, su testimonio va acá. | Alto | S | Fotos y nombres del equipo (pregunta 1) |
| 5 | **Capturas reales del panel** en Producto y Plataforma, desde el MOCK pero sin datos que el producto no tenga. | Medio | S–M | — |
| 6 | **SEO básico:** `robots.txt` y `sitemap.xml` públicos (matcher de `proxy.ts`); `canonical` a `fleter.com.ar`; JSON-LD `Organization`. | Medio | S | — |
| 7 | **Peso:** sacar `GoogleMapsProvider` y `AuthProvider` del árbol de la landing; medir Lighthouse en celular; evaluar sacar el canvas 3D (el video ya cubre el hero, y se irían `three` + r3f + drei). | Medio | M | Tu OK para el 3D (pregunta 5) |
| 8 | **Accesibilidad:** pestañas con teclado en Funciones; texto de los pasos visible sin depender del scroll; medir contraste. | Medio | S | — |

### Preguntas antes de implementar

1. ¿Hay algún cliente, piloto o conocido que podamos **nombrar o citar**, aunque sea uno?
   ¿Y fotos y nombres del equipo para "Quiénes somos"?
2. ¿Qué **número de WhatsApp** comercial usamos?
3. ¿Con qué servicio se **envía el formulario**? El dominio ya usa Zoho Mail; otra opción
   es Resend. Agregar una dependencia o un servicio es decisión tuya.
4. ¿Se puede contar el **modelo de precio** sin cifras? D4 está cerrada ("fee fijo por
   viaje administrado"), pero D2 y D3 siguen abiertas.
5. ¿**Mantenemos la escena 3D** del hero? Gustó el 07-10, pero es el grueso del peso de
   JavaScript.
6. ¿Hay una **oferta de piloto** pensada? Es lo que habilita la opción C.

### Fuera de alcance, pero lo encontré

- Hay **2194 archivos de build commiteados** en `.next-vfy-pyme/` y `.next-vfy-staging/`.
  No afectan la landing, pero inflan el repo y tienen URLs de `localhost` en las meta
  etiquetas.

---

## Método y límites

- **Repo:** lectura de `OPEN.md`, `CLAUDE.md`, `README.md`, `docs/PROYECTO.md`,
  `docs/CAMBIOS-LANDING-24-09.md`, `docs/CAMBIOS-LANDING-07-10.md`,
  `docs/CAMBIOS-UX-20-10.md` y de todo `app/(marketing)/`, `components/landing/` y
  `styles/landing/`.
- **Producción:** recorrido en el navegador de la sesión (1024×768 y 375×812), medición
  con la Performance API y `curl` a `robots.txt`, `sitemap.xml` y la imagen social. **No
  es Lighthouse ni un celular real.**
- **Referentes:** la estructura de cada página se extrajo de su texto con un modelo, así
  que puede omitir elementos que sólo son visuales (sobre todo, si las imágenes son
  capturas o ilustraciones). Los heroes que cargaron se miraron en el navegador. Datos al
  21-10-2026.
- **Investigación general:** las guías de conversión B2B son de agencias y proveedores;
  las únicas fuentes con método publicado son NN/g, Unbounce y web.dev.

## Fuentes

**Investigación**
- NN/g — [Scrolling and Attention](https://www.nngroup.com/articles/scrolling-and-attention/) (2018)
- NN/g — [Scrolljacking 101](https://www.nngroup.com/articles/scrolljacking-101/)
- Unbounce — [Conversion Benchmark Report](https://unbounce.com/conversion-benchmark-report/) (2024)
- web.dev — [Web Vitals](https://web.dev/articles/vitals)
- Genesys Growth — [Designing B2B SaaS landing pages](https://genesysgrowth.com/blog/designing-b2b-saas-landing-pages) y [Components](https://genesysgrowth.com/blog/components-b2b-saas-landing-pages)
- Sproutworth — [15 B2B Landing Page Examples](https://www.sproutworth.com/b2b-landing-page-examples/)
- Statista — [Social networks penetration, Argentina](https://www.statista.com/statistics/1313074/social-networks-penetration-argentina)
- Mercado — [WhatsApp como infraestructura comercial en Argentina](https://mercado.com.ar/tendencias/whatsapp-se-consolida-como-infraestructura-critica-para-operaciones-comerciales-en-argentina)
- Forbes Argentina — [Avancargo](https://www.forbesargentina.com/negocios/las-claves-empresa-logistica-avancargo-facturar-us-20-millones-2023-n29341)
- Capterra — [Driv.in vs SimpliRoute](https://www.capterra.es/compare/147906/148072/driv-in/vs/simpliroute)

**Landings analizadas**
- [Avancargo](https://www.avancargo.com/) · [Drivin](https://www.driv.in/) · [DispatchTrack / Beetrack](https://www.beetrack.com/es) · [SimpliRoute](https://simpliroute.com/es)
- [Onfleet](https://onfleet.com/) · [Routific](https://www.routific.com/) · [Spoke Dispatch](https://spoke.com/dispatch) · [Jobber](https://www.getjobber.com/)
- [Samsara](https://www.samsara.com/) · [Motive](https://gomotive.com/) · [Nuvocargo](https://www.nuvocargo.com/)

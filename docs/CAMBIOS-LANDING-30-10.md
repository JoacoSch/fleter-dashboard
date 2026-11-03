# Landing v2 — sesión del 30-10-2026

> Rama `feat/tomas-9ey0g1`. Implementa la recomendación de `docs/landing-research.md`
> con el pedido del usuario: **minimalista y lista para producción**. Pendientes del
> producto en `docs/landing-pendientes.md`. Capturas en `docs/landing-v2/`.

## Qué cambió

| Antes (v1, 24-09) | Ahora (v2) |
|---|---|
| Hero WebGL (three + r3f + drei), video, GSAP, Lenis; ~10 pantallas de scroll secuestrado | HTML estático del servidor, scroll nativo. 7,3 pantallas en escritorio, 10,8 en celular |
| CTA "Empezar" → `/contacto` en otra pestaña, formulario que no enviaba | CTA "Agendá una charla" → `#contacto` en la misma página; el formulario **envía** |
| Copy con funciones que no existen | **Sólo lo que el producto ya hace.** Nada de "Próximamente" (01-11): foto del remito, peso y pallets, liquidación y exportar no se mencionan |
| "Métricas" con cifras del producto | "Antes / con Fleter" |
| `robots.txt` y `sitemap.xml` daban 307 al login | Públicos; `canonical`, OG y JSON-LD (`Organization` + `FAQPage`) |

Se borraron `components/landing/{fx,three,sections,ui}`, `styles/landing/*`,
`public/landing/*` (videos) y las dependencias `three`, `@react-three/*`, `gsap`,
`lenis` y `@types/three` (no se usaban fuera de la landing).

## Archivos

| Qué | Dónde |
|---|---|
| Copy de toda la landing (pasos, funciones, FAQ, equipo) | `lib/landing.ts` |
| Política de privacidad (Ley 25.326) | `app/(marketing)/privacidad/page.tsx` |
| Mail, WhatsApp, validación del formulario | `lib/contacto.ts` (+ `__tests__/unit/contacto.test.ts`) |
| Envío del formulario | `app/api/contacto/route.ts` |
| Secciones | `components/landing/*.tsx` (sólo `ContactForm` es de cliente) |
| Estilos (scope `.lp`) | `styles/landing.css` |
| SEO | `app/robots.ts`, `app/sitemap.ts`, metadata en `app/(marketing)/layout.tsx` |

## Variables de entorno

| Variable | Para qué | Sin configurar |
|---|---|---|
| `RESEND_API_KEY` | Envío del formulario (API HTTP de Resend, sin dependencia) | `/api/contacto` responde 503 y el formulario ofrece un `mailto:` con los datos ya cargados |
| `CONTACTO_REMITENTE` | Remitente verificado en Resend, ej. `Fleter <web@fleter.com.ar>` | ídem |
| `NEXT_PUBLIC_WHATSAPP_NUMERO` | Opcional: reemplaza el número comercial, sólo dígitos con código de país | Usa el de `lib/contacto.ts`: **+54 9 11 3024-2129** (01-11) |

El mail llega a `contacto@fleter.com.ar` con `reply_to` del visitante. Antispam:
honeypot (`sitio`) y límites de largo; no hay rate limit.

## Cómo actualizar el contenido

- **Salió una función nueva:** agregarla en `lib/landing.ts` (no se anuncian funciones antes de que existan).
- **Equipo:** completar `EQUIPO` y `EQUIPO_INTRO`; la sección aparece sola.
- **Precio:** agregar la pregunta "¿Cuánto cuesta?" a `FAQ` cuando D2 lo permita.

## Verificado

- `tsc`, `eslint`, `vitest` (47 + 7 nuevos) y `next build` OK.
- Build de producción local recorrido con Chromium a 1366 y 375 px: sin scroll
  horizontal, sin errores de consola; validación del formulario, fallback `mailto:`
  ante 503, `/contacto` → 307 a `/#contacto`, `robots.txt` público.
- e2e de la landing (`__tests__/e2e/auth.spec.ts`) actualizado; sus aserciones se
  corrieron a mano con el Chromium del entorno (el Playwright del proyecto pide otra
  versión del navegador).

## No verificado / pendiente

- **Envío real por Resend:** faltan las claves. Probar en preview antes del deploy.
- **Lighthouse** en celular: no se corrió.
- El layout raíz sigue montando `AuthProvider` y `GoogleMapsProvider` en la landing
  (sin `NEXT_PUBLIC_FIREBASE_*` la landing no carga). Conviene moverlos a los layouts
  de los grupos que los usan.
- La imagen social (`app/(marketing)/opengraph-image.png`) es la de la v1.

## 01-11 — Ajustes después de comparar con Galo AI

- **Sin "Próximamente":** se sacaron la etiqueta y todo lo que no existe. "Antes / con
  Fleter" quedó con lo real (confirmación con ubicación y hora, comprobantes del mes,
  búsqueda por fecha, estado o chofer); la tarjeta de liquidación se cambió por
  "Cada viaje, documentado"; la grilla de funciones quedó en 6.
- **Política de privacidad** en `/privacidad` (pública, en el sitemap), con link en el
  pie y debajo del botón del formulario. **Falta la razón social** del responsable
  de los datos (hoy dice "Fleter"); revisarla con quien corresponda antes de publicar.
- **Botón flotante de WhatsApp** en celular (≤ 760 px), sólo con número configurado.
- Nav y CTA ahora apuntan a `/#…` para funcionar también desde `/privacidad`.
- **"Flota propia" → "fleteros de confianza"** (01-11): el segmento de D1 son PyMEs
  con *fleteros propios habituales* (independientes, con vehículo propio, que pueden
  trabajar para varias PyMEs), no empresas con camiones y choferes en relación de
  dependencia. Cambió la etiqueta del hero, "Charla", la pregunta de liquidación del
  FAQ y el campo del formulario ("¿Con cuántos fleteros trabajás?").
- **WhatsApp comercial +54 9 11 3024-2129** cargado como default en `lib/contacto.ts`;
  el chat abre con "Hola Fleter, quiero saber más." **Agendar:** `/fleter.vcf`
  (`app/fleter.vcf/route.ts`) entrega una vCard "Fleter" con WhatsApp y mail; el link
  "Agendá a Fleter en tus contactos" está en la sección de contacto. Una web no puede
  agendar sola: el celular muestra "Crear contacto" y la persona confirma.

## 03-11 — Programa de primeros clientes

- Fleter se presenta como **primera versión**: se buscan **10 empresas** que la
  prueben, **gratis los primeros 2 meses**, a cambio de usarla en viajes reales y una
  charla cada 15 días. Después: precio especial para los primeros clientes, o lo
  dejan sin costo. Sin cifras (D2 sigue abierta).
- Sección nueva `Programa` (`#primeros-clientes`, entre "Empezar" y FAQ), línea en el
  hero y pregunta "¿Cuánto cuesta?" en el FAQ. Cupos, meses y textos en `PROGRAMA`
  de `lib/landing.ts`.
- El CTA "Agendá una charla" ahora aparece 4 veces; el e2e se actualizó.

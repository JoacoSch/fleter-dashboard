# Landing v2 — sesión del 30-10-2026

> Rama `feat/tomas-9ey0g1`. Implementa la recomendación de `docs/landing-research.md`
> con el pedido del usuario: **minimalista y lista para producción**. Pendientes del
> producto en `docs/landing-pendientes.md`. Capturas en `docs/landing-v2/`.

## Qué cambió

| Antes (v1, 24-09) | Ahora (v2) |
|---|---|
| Hero WebGL (three + r3f + drei), video, GSAP, Lenis; ~10 pantallas de scroll secuestrado | HTML estático del servidor, scroll nativo. 7,3 pantallas en escritorio, 10,8 en celular |
| CTA "Empezar" → `/contacto` en otra pestaña, formulario que no enviaba | CTA "Agendá una charla" → `#contacto` en la misma página; el formulario **envía** |
| Copy con funciones que no existen | Sólo lo real; lo que viene lleva **Próximamente** (foto del remito, peso y pallets, liquidación, exportar) |
| "Métricas" con cifras del producto | "Antes / con Fleter" |
| `robots.txt` y `sitemap.xml` daban 307 al login | Públicos; `canonical`, OG y JSON-LD (`Organization` + `FAQPage`) |

Se borraron `components/landing/{fx,three,sections,ui}`, `styles/landing/*`,
`public/landing/*` (videos) y las dependencias `three`, `@react-three/*`, `gsap`,
`lenis` y `@types/three` (no se usaban fuera de la landing).

## Archivos

| Qué | Dónde |
|---|---|
| Copy de toda la landing (pasos, funciones, FAQ, equipo, `pronto`) | `lib/landing.ts` |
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
| `NEXT_PUBLIC_WHATSAPP_NUMERO` | Sólo dígitos con código de país, ej. `5491123456789` | No se muestra ningún botón de WhatsApp |

El mail llega a `contacto@fleter.com.ar` con `reply_to` del visitante. Antispam:
honeypot (`sitio`) y límites de largo; no hay rate limit.

## Cómo actualizar el contenido

- **Algo dejó de ser "Próximamente":** sacar `pronto: true` en `lib/landing.ts`.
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

# Registro que entra directo — 14-12-2026

Pedido: después de crear la cuenta se entra directo a la app, sin pasar por el login. El backend
ya lo soporta en staging y prod (`POST /api/auth/registro-cliente` con token). Sólo front.

## Flujo con mail y contraseña (`/registro` → "Soy una PyME")
1. `createUserWithEmailAndPassword` en el front: deja la sesión de Firebase iniciada.
2. `POST /api/auth/registro-cliente` con `Authorization: Bearer <idToken>` y body
   `{ nombre, apellido, dni, telefono? }` — **sin** `email` ni `contrasena`.
3. Con el 201: cookie de sesión, `/auth/me` y a `homeForRole` (`/panel`; sin PyME, `/onboarding`).

Errores:
- `auth/email-already-in-use` → "Ya tenés una cuenta con este mail: iniciá sesión" (link al login).
- 409 `El DNI ya esta registrado` → se muestra y se deja corregir. Al reintentar, si el usuario de
  Firebase actual tiene el mismo mail se reusa (no se crea otra cuenta); si cambió el mail se cierra
  esa sesión y se crea la cuenta nueva.
- Los demás errores de Firebase salen en castellano (`lib/errores-auth.ts`, con tests).

## Google
- `/registro` (PyME) y `/login` tienen "Continuar con Google". Si la cuenta ya existe en el backend
  entra directo; si `/auth/login` da 404 va a **`/completar-registro`**.
- `/completar-registro` (nueva, pública en `proxy.ts`): nombre y apellido sugeridos desde Google,
  DNI y teléfono opcional → `registro-cliente` con token → entra directo. "Usar otra" cierra la sesión.
- Sin sesión de Firebase manda a `/login`; con el usuario ya registrado, a su home.

## Cortes a mitad de camino
Si la persona cierra la página después de crear la cuenta en Firebase, al volver a entrar
`/auth/login` da 404 USUARIO_NO_REGISTRADO y la web la manda a `/completar-registro` (desde el
login, o solo con abrir `/login` si la sesión de Firebase sigue viva en la pestaña).

## Código
- `hooks/useAuth.tsx`: `register` (Firebase + `completarRegistro`), `completarRegistro`, estado
  `registroPendiente`, y `login`/`loginWithGoogle` devuelven `null` cuando falta el registro.
- `app/(auth)/registro/page.tsx`, `app/(auth)/login/page.tsx`, `app/(auth)/completar-registro/page.tsx`.
- `components/GoogleIcon.tsx`, `lib/errores-auth.ts`.

## No cambia
- Registro de **conductor** y de **gerente**: siguen con el flujo viejo (body con email y
  contraseña + `signInWithEmailAndPassword`), que ya entraba directo. Google para choferes no está:
  `/completar-registro` crea siempre una cuenta `CLIENTE`.

## Sin verificar
Probado en MOCK (e2e `__tests__/e2e/auth.spec.ts`, 5/5). **No probado contra staging**: crea
cuentas reales. Google en `fleter.com.ar` además necesita el dominio autorizado en Firebase
(ver `PENDING.md`).

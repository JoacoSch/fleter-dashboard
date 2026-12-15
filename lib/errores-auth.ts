/**
 * Mensajes en castellano para los errores de Firebase Auth. Firebase tira
 * `FirebaseError` con `code` del estilo `auth/email-already-in-use` y un
 * `message` en inglés ("Firebase: Error (auth/...)") que no sirve mostrar.
 *
 * Módulo puro (sin imports de Firebase) para poder testearlo.
 */

/** El `code` de un error de Firebase Auth, o `null` si no es uno. */
export function codigoFirebase(err: unknown): string | null {
  const code = (err as { code?: unknown } | null)?.code;
  return typeof code === "string" && code.startsWith("auth/") ? code : null;
}

const MENSAJES: Record<string, string> = {
  "auth/email-already-in-use": "Ya tenés una cuenta con este mail: iniciá sesión",
  "auth/invalid-email": "El email no es válido.",
  "auth/weak-password": "La contraseña es muy débil: usá al menos 8 caracteres.",
  "auth/invalid-credential": "Email o contraseña incorrectos.",
  "auth/wrong-password": "Email o contraseña incorrectos.",
  "auth/user-not-found": "Email o contraseña incorrectos.",
  "auth/user-disabled": "Esta cuenta está deshabilitada.",
  "auth/too-many-requests": "Demasiados intentos. Esperá unos minutos y probá de nuevo.",
  "auth/network-request-failed": "No hay conexión. Revisá internet y probá de nuevo.",
  "auth/popup-blocked": "El navegador bloqueó la ventana de Google. Permití las ventanas emergentes y probá de nuevo.",
  "auth/account-exists-with-different-credential":
    "Ya tenés una cuenta con este mail con otro método de ingreso: entrá con email y contraseña.",
  "auth/unauthorized-domain": "Este dominio no está habilitado para entrar con Google.",
  "auth/operation-not-allowed": "Este método de ingreso no está habilitado.",
  // Safari en iPhone (sobre todo en navegación privada) bloquea el almacenamiento
  // entre sitios que usa la ventana de Google cuando authDomain no es fleter.com.ar.
  "auth/missing-initial-state":
    "Tu navegador no dejó terminar el ingreso con Google. Probá fuera de la navegación privada o entrá con email y contraseña.",
  "auth/web-storage-unsupported":
    "Tu navegador tiene bloqueado el almacenamiento. Probá fuera de la navegación privada o entrá con email y contraseña.",
  "auth/operation-not-supported-in-this-environment":
    "Tu navegador no permite entrar con Google acá. Entrá con email y contraseña.",
};

/** La persona cerró o canceló el popup de Google: no es un error que mostrar. */
const SILENCIOSOS = new Set(["auth/popup-closed-by-user", "auth/cancelled-popup-request"]);

/**
 * Texto para mostrar. Devuelve `""` cuando no hay nada que mostrar (popup
 * cerrado por la persona). Los errores que no son de Firebase (p. ej. un
 * `ApiError` del backend) pasan con su `message`.
 */
export function mensajeErrorAuth(err: unknown, porDefecto: string): string {
  const code = codigoFirebase(err);
  if (code) {
    if (SILENCIOSOS.has(code)) return "";
    // Código sin traducir: se muestra para poder diagnosticarlo.
    return MENSAJES[code] ?? `${porDefecto} (${code})`;
  }
  return err instanceof Error && err.message ? err.message : porDefecto;
}

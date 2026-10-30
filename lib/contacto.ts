/**
 * Contacto comercial de la landing. Vive acá (no en un archivo "use client") para
 * poder usarlo en páginas de servidor, en el Route Handler y en los tests.
 */
export const CONTACT_EMAIL = "contacto@fleter.com.ar";

/**
 * WhatsApp comercial, sólo dígitos con código de país (ej. `5491123456789`).
 * Sin configurar, la landing no muestra ningún botón de WhatsApp.
 */
export const WHATSAPP_NUMERO = (process.env.NEXT_PUBLIC_WHATSAPP_NUMERO ?? "").replace(/\D/g, "");

export function whatsappHref(texto = "Hola, quiero saber más sobre Fleter."): string | null {
  if (!WHATSAPP_NUMERO) return null;
  return `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(texto)}`;
}

export const RANGOS_CHOFERES = ["1 a 3", "4 a 10", "11 a 30", "Más de 30"] as const;

export type Contacto = {
  nombre: string;
  empresa: string;
  email: string;
  telefono: string;
  choferes: string;
  mensaje: string;
};

export type CampoContacto = keyof Contacto;

const LIMITES: Record<CampoContacto, number> = {
  nombre: 120,
  empresa: 120,
  email: 200,
  telefono: 40,
  choferes: 20,
  mensaje: 2000,
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Resultado =
  | { ok: true; data: Contacto }
  | { ok: false; errores: Partial<Record<CampoContacto, string>> };

function texto(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

/** Valida lo que llega del formulario. Corre igual en el navegador y en el servidor. */
export function validarContacto(input: unknown): Resultado {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const data: Contacto = {
    nombre: texto(raw.nombre),
    empresa: texto(raw.empresa),
    email: texto(raw.email).toLowerCase(),
    telefono: texto(raw.telefono),
    choferes: texto(raw.choferes),
    mensaje: texto(raw.mensaje),
  };

  const errores: Partial<Record<CampoContacto, string>> = {};
  if (!data.nombre) errores.nombre = "Decinos tu nombre.";
  if (!data.empresa) errores.empresa = "Decinos el nombre de tu empresa.";
  if (!EMAIL_RE.test(data.email)) errores.email = "Revisá el mail.";
  if (data.telefono && data.telefono.replace(/\D/g, "").length < 8) errores.telefono = "Revisá el teléfono.";
  if (data.choferes && !(RANGOS_CHOFERES as readonly string[]).includes(data.choferes)) {
    errores.choferes = "Elegí una de las opciones.";
  }
  for (const campo of Object.keys(LIMITES) as CampoContacto[]) {
    if (data[campo].length > LIMITES[campo]) errores[campo] = "Es demasiado largo.";
  }

  return Object.keys(errores).length ? { ok: false, errores } : { ok: true, data };
}

/** El pedido en texto plano: cuerpo del mail que nos llega y del `mailto:` de respaldo. */
export function textoContacto(c: Contacto): string {
  return [
    `Nombre: ${c.nombre}`,
    `Empresa: ${c.empresa}`,
    `Email: ${c.email}`,
    `Teléfono: ${c.telefono || "—"}`,
    `Choferes: ${c.choferes || "—"}`,
    "",
    c.mensaje || "(sin mensaje)",
  ].join("\n");
}

/** Respaldo si el envío falla: abre el cliente de mail con todo lo que ya escribió. */
export function mailtoContacto(c: Contacto): string {
  const asunto = `Quiero una charla — ${c.empresa || c.nombre}`;
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(textoContacto(c))}`;
}

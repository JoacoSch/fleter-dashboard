/**
 * Contacto comercial de la landing. Vive acá (no en un archivo "use client") para
 * poder usarlo en páginas de servidor, en el Route Handler y en los tests.
 */
export const CONTACT_EMAIL = "contacto@fleter.com.ar";

/**
 * WhatsApp comercial, sólo dígitos con código de país. `NEXT_PUBLIC_WHATSAPP_NUMERO`
 * lo reemplaza sin tocar código.
 */
export const WHATSAPP_NUMERO = (process.env.NEXT_PUBLIC_WHATSAPP_NUMERO || "5491130242129").replace(/\D/g, "");

/** Para mostrar: `+54 9 11 3024-2129`. */
export function whatsappVisible(numero = WHATSAPP_NUMERO): string {
  const m = numero.match(/^549(11)(\d{4})(\d{4})$/);
  return m ? `+54 9 ${m[1]} ${m[2]}-${m[3]}` : `+${numero}`;
}

export function whatsappHref(texto = "Hola Fleter, quiero saber más."): string | null {
  if (!WHATSAPP_NUMERO) return null;
  return `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(texto)}`;
}

/**
 * Tarjeta de contacto (vCard 3.0) para que el visitante agende a Fleter con un toque.
 * La sirve `app/fleter.vcf/route.ts`.
 */
export function vcardFleter(): string {
  return [
    "BEGIN:VCARD",
    "VERSION:3.0",
    "N:;Fleter;;;",
    "FN:Fleter",
    "ORG:Fleter",
    ...(WHATSAPP_NUMERO ? [`TEL;TYPE=CELL,VOICE:+${WHATSAPP_NUMERO}`] : []),
    `EMAIL;TYPE=WORK:${CONTACT_EMAIL}`,
    "URL:https://fleter.com.ar",
    "END:VCARD",
    "",
  ].join("\r\n");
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
    `Fleteros: ${c.choferes || "—"}`,
    "",
    c.mensaje || "(sin mensaje)",
  ].join("\n");
}

/** Respaldo si el envío falla: abre el cliente de mail con todo lo que ya escribió. */
export function mailtoContacto(c: Contacto): string {
  const asunto = `Quiero una charla — ${c.empresa || c.nombre}`;
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(textoContacto(c))}`;
}

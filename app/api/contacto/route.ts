import { NextResponse } from "next/server";
import { CONTACT_EMAIL, textoContacto, validarContacto } from "@/lib/contacto";

/**
 * Formulario de contacto de la landing → mail a `CONTACT_EMAIL`.
 *
 * Envía por la API HTTP de Resend (sin dependencia nueva). Necesita:
 *   - `RESEND_API_KEY`
 *   - `CONTACTO_REMITENTE`, un remitente de un dominio verificado en Resend
 *     (ej. `Fleter <web@fleter.com.ar>`).
 * Sin configurar responde 503 y el formulario ofrece mandar lo mismo por mail
 * (`mailto:` con los datos cargados): el pedido nunca se pierde.
 */
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "json-invalido" }, { status: 400 });
  }

  // Honeypot: los bots completan el campo oculto. Se les responde "ok" sin enviar.
  if (typeof body.sitio === "string" && body.sitio.trim()) {
    return NextResponse.json({ ok: true });
  }

  const r = validarContacto(body);
  if (!r.ok) return NextResponse.json({ error: "invalido", errores: r.errores }, { status: 422 });

  const apiKey = process.env.RESEND_API_KEY;
  const remitente = process.env.CONTACTO_REMITENTE;
  if (!apiKey || !remitente) {
    return NextResponse.json({ error: "sin-envio" }, { status: 503 });
  }

  const c = r.data;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: remitente,
        to: [CONTACT_EMAIL],
        reply_to: c.email,
        subject: `Charla — ${c.empresa} (${c.nombre})`,
        text: textoContacto(c),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error("[contacto] Resend respondió", res.status, await res.text().catch(() => ""));
      return NextResponse.json({ error: "envio-fallido" }, { status: 502 });
    }
  } catch (e) {
    console.error("[contacto] no se pudo enviar", e);
    return NextResponse.json({ error: "envio-fallido" }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}

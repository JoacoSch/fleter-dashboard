import { vcardFleter } from "@/lib/contacto";

/** Tarjeta de contacto de Fleter: el celular ofrece "Crear contacto" al abrirla. */
export function GET() {
  return new Response(vcardFleter(), {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": 'attachment; filename="Fleter.vcf"',
      "Cache-Control": "public, max-age=3600",
    },
  });
}

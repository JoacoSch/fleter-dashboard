import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/landing/Secciones";
import { CONTACT_EMAIL } from "@/lib/contacto";

export const metadata: Metadata = {
  title: "Política de privacidad — Fleter",
  description: "Qué datos junta el sitio de Fleter, para qué los usa y cómo pedir que se borren.",
  alternates: { canonical: "/privacidad" },
};

const ACTUALIZADA = "1 de noviembre de 2026";

/**
 * Política de privacidad del sitio público (landing y formulario de contacto).
 * No cubre la plataforma (panel y app), que tiene sus propios términos.
 */
export default function PrivacidadPage() {
  return (
    <>
      <article className="lp-wrap lp-doc">
        <h1 className="lp-h2">Política de privacidad</h1>
        <p className="lp-micro">Última actualización: {ACTUALIZADA}.</p>

        <p>
          Esta política explica qué datos personales junta el sitio de Fleter (fleter.com.ar), para qué los usamos y
          qué derechos tenés sobre ellos, según la Ley 25.326 de Protección de Datos Personales.
        </p>

        <h2>Qué datos juntamos</h2>
        <p>Sólo los que nos das en el formulario de contacto:</p>
        <ul>
          <li>Nombre y empresa.</li>
          <li>Email y, si lo cargás, teléfono o WhatsApp.</li>
          <li>Cuántos choferes tenés y el mensaje que nos escribas, si los completás.</li>
        </ul>
        <p>El sitio no usa cookies de publicidad ni herramientas de seguimiento de terceros.</p>

        <h2>Para qué los usamos</h2>
        <p>
          Para responderte y coordinar una charla sobre Fleter. No los vendemos ni los cedemos, y no te vamos a sumar a
          listas de correo sin preguntarte.
        </p>

        <h2>Con quién los compartimos</h2>
        <p>
          El formulario se envía a nuestro correo a través de un proveedor de envío de emails, que procesa los datos
          sólo para entregar el mensaje. Fuera de eso, no compartimos tus datos con nadie, salvo que una ley o una
          autoridad competente nos lo exija.
        </p>

        <h2>Cuánto tiempo los guardamos</h2>
        <p>
          Mientras dure la conversación comercial con vos. Si no avanzamos, los borramos dentro de los 12 meses, o antes
          si nos lo pedís.
        </p>

        <h2>Tus derechos</h2>
        <p>
          Podés pedirnos en cualquier momento ver, corregir o borrar tus datos escribiendo a{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. Te respondemos dentro de los 10 días hábiles.
        </p>
        <p>
          La Agencia de Acceso a la Información Pública, órgano de control de la Ley 25.326, atiende las denuncias y
          reclamos de quienes consideren afectados sus derechos.
        </p>

        <h2>Cambios</h2>
        <p>Si cambiamos esta política, actualizamos la fecha de arriba.</p>

        <p>
          <Link href="/" className="lp-link">
            Volver al inicio
          </Link>
        </p>
      </article>
      <Footer />
    </>
  );
}

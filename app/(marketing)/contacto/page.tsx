import Link from "next/link";
import ContactForm from "@/components/landing/sections/ContactForm";
import { CONTACT_EMAIL } from "@/lib/contacto";

export const metadata = {
  title: "Contacto — Fleter",
  description: "Contanos cómo trabajás y te escribimos para ver cómo Fleter encaja en tu operación.",
};

export default function ContactoPage() {
  return (
    <section className="lp-contact">
      <div className="lp-contact__grid">
        <div className="lp-contact__intro" data-reveal>
          <p className="lp-eyebrow">
            <i /> Contacto
          </p>
          <h1 className="lp-display">Contanos cómo trabajás.</h1>
          <p className="lp-lead">
            Dejanos tus datos y te escribimos para ver cómo Fleter encaja en tu operación. Sin compromiso.
          </p>

          <div className="lp-contact__mail">
            <span>También por mail</span>
            <a href={`mailto:${CONTACT_EMAIL}`} className="lp-mono">
              {CONTACT_EMAIL}
            </a>
          </div>

          <Link href="/" className="lp-link">
            Volver al inicio
          </Link>
        </div>

        <div className="lp-contact__form" data-reveal style={{ "--d": "0.12s" } as React.CSSProperties}>
          <ContactForm />
        </div>
      </div>
    </section>
  );
}

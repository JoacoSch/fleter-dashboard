import { CONTACT_EMAIL, whatsappHref, whatsappVisible } from "@/lib/contacto";
import ContactForm from "./ContactForm";

export default function Contacto() {
  const wa = whatsappHref();
  return (
    <section className="lp-sec lp-sec--alt" id="contacto" aria-labelledby="contacto-titulo">
      <div className="lp-wrap lp-contacto">
        <div className="lp-contacto__intro">
          <h2 className="lp-h2" id="contacto-titulo">
            Contanos cómo trabajás.
          </h2>
          <p className="lp-lead">
            Dejanos tus datos y coordinamos una charla para ver cómo Fleter encaja en tu operación. Sin compromiso.
          </p>
          <ul className="lp-contacto__canales">
            {wa && (
              <li>
                WhatsApp:{" "}
                <a className="lp-link" href={wa} target="_blank" rel="noopener noreferrer">
                  {whatsappVisible()}
                </a>
              </li>
            )}
            <li>
              O por mail:{" "}
              <a className="lp-link" href={`mailto:${CONTACT_EMAIL}`}>
                {CONTACT_EMAIL}
              </a>
            </li>
            <li>
              {/* Un <a> común: es un archivo, no una página que Next deba prefetchear. */}
              <a className="lp-link" href="/fleter.vcf" download="Fleter.vcf">
                Agendá a Fleter en tus contactos
              </a>
            </li>
          </ul>
        </div>
        <ContactForm />
      </div>
    </section>
  );
}

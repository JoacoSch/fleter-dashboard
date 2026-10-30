import Isotipo from "@/components/Isotipo";
import { whatsappHref } from "@/lib/contacto";

export function Wordmark() {
  return (
    <span className="lp-mark" aria-label="Fleter">
      <Isotipo />
      <span aria-hidden="true">
        Fleter<em>.</em>
      </span>
    </span>
  );
}

/** Etiqueta para lo que se muestra en la landing y todavía no está en el producto. */
export function Pronto() {
  return <span className="lp-pronto">Próximamente</span>;
}

function Flecha() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** El CTA principal, siempre igual: baja al formulario de la misma página. */
export function CtaCharla({ grande = false }: { grande?: boolean }) {
  return (
    <a href="#contacto" className={`lp-btn${grande ? " lp-btn--lg" : ""}`}>
      <span>Agendá una charla</span>
      <Flecha />
    </a>
  );
}

/** Secundario. Sin número configurado no se muestra. */
export function CtaWhatsapp() {
  const href = whatsappHref();
  if (!href) return null;
  return (
    <a href={href} className="lp-btn lp-btn--ghost lp-btn--lg" target="_blank" rel="noopener noreferrer">
      Escribinos por WhatsApp
    </a>
  );
}

export function Encabezado({ titulo, bajada, id }: { titulo: string; bajada?: string; id?: string }) {
  return (
    <header className="lp-head">
      <h2 className="lp-h2" id={id}>
        {titulo}
      </h2>
      {bajada && <p className="lp-lead">{bajada}</p>}
    </header>
  );
}

import Link from "next/link";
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

function Flecha() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** El CTA principal, siempre igual: lleva al formulario de la landing. */
export function CtaCharla({ grande = false }: { grande?: boolean }) {
  return (
    <Link href="/#contacto" className={`lp-btn${grande ? " lp-btn--lg" : ""}`}>
      <span>Agendá una charla</span>
      <Flecha />
    </Link>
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

/** Botón fijo de WhatsApp, sólo en celular. Sin número configurado no se muestra. */
export function WhatsappFlotante() {
  const href = whatsappHref();
  if (!href) return null;
  return (
    <a href={href} className="lp-wa" target="_blank" rel="noopener noreferrer" aria-label="Escribinos por WhatsApp">
      <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
        <path
          fill="currentColor"
          d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.4-.2Z"
        />
      </svg>
    </a>
  );
}

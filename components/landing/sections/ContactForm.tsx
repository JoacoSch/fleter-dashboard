"use client";

import { useState, type FormEvent } from "react";

export const CONTACT_EMAIL = "contacto@fleter.com.ar";

/**
 * Formulario de contacto — MAQUETA. Todavía no envía nada: al enviar muestra un aviso honesto
 * con el mail de contacto, para que nadie crea que el mensaje llegó. Cuando haya backend
 * (Route Handler o servicio de mail), el envío real va en `onSubmit`.
 */
export default function ContactForm() {
  const [submitted, setSubmitted] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <form className="lp-form" onSubmit={onSubmit} aria-describedby={submitted ? "lp-form-notice" : undefined}>
      <div className="lp-field">
        <label htmlFor="contact-email">Email</label>
        <input
          id="contact-email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="vos@tuempresa.com"
          required
        />
      </div>

      <div className="lp-field">
        <label htmlFor="contact-phone">Teléfono</label>
        <input
          id="contact-phone"
          name="telefono"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          placeholder="11 2345 6789"
          required
        />
      </div>

      <div className="lp-field">
        <label htmlFor="contact-message">Mensaje</label>
        <textarea
          id="contact-message"
          name="mensaje"
          rows={5}
          placeholder="Contanos cuántos viajes hacés por mes y qué querés resolver."
          required
        />
      </div>

      <button type="submit" className="lp-btn lp-btn--lg lp-form__submit">
        <span>Enviar</span>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {submitted && (
        <p id="lp-form-notice" className="lp-notice" role="status">
          Todavía no podemos recibir mensajes desde acá. Escribinos a{" "}
          <a className="lp-link" href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>{" "}
          y te respondemos.
        </p>
      )}
    </form>
  );
}

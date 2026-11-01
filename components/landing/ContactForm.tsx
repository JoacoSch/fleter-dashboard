"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  CONTACT_EMAIL,
  RANGOS_CHOFERES,
  mailtoContacto,
  validarContacto,
  type CampoContacto,
  type Contacto,
} from "@/lib/contacto";

type Estado =
  | { tipo: "editando" }
  | { tipo: "enviando" }
  | { tipo: "enviado" }
  // El envío no salió: se ofrece mandar lo mismo por mail, con los datos ya cargados.
  | { tipo: "fallo"; contacto: Contacto };

const VACIO: Contacto = { nombre: "", empresa: "", email: "", telefono: "", choferes: "", mensaje: "" };

export default function ContactForm() {
  const [valores, setValores] = useState<Contacto>(VACIO);
  const [errores, setErrores] = useState<Partial<Record<CampoContacto, string>>>({});
  const [estado, setEstado] = useState<Estado>({ tipo: "editando" });

  const set = (campo: CampoContacto) => (e: { target: { value: string } }) => {
    setValores((v) => ({ ...v, [campo]: e.target.value }));
    if (errores[campo]) setErrores((prev) => ({ ...prev, [campo]: undefined }));
  };

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const sitio = new FormData(e.currentTarget).get("sitio");
    const r = validarContacto(valores);
    if (!r.ok) {
      setErrores(r.errores);
      const primero = Object.keys(r.errores)[0];
      document.getElementById(`contacto-${primero}`)?.focus();
      return;
    }

    setEstado({ tipo: "enviando" });
    try {
      const res = await fetch("/api/contacto", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...r.data, sitio }),
      });
      if (res.ok) {
        setEstado({ tipo: "enviado" });
        setValores(VACIO);
        return;
      }
      if (res.status === 422) {
        const body = await res.json().catch(() => ({}));
        setErrores(body.errores ?? {});
        setEstado({ tipo: "editando" });
        return;
      }
      setEstado({ tipo: "fallo", contacto: r.data });
    } catch {
      setEstado({ tipo: "fallo", contacto: r.data });
    }
  }

  if (estado.tipo === "enviado") {
    return (
      <div className="lp-form lp-form--ok" role="status">
        <p className="lp-h3">Recibimos tus datos.</p>
        <p>Te escribimos para coordinar la charla.</p>
        <button type="button" className="lp-link" onClick={() => setEstado({ tipo: "editando" })}>
          Volver al formulario
        </button>
      </div>
    );
  }

  const campo = (id: CampoContacto, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div className="lp-field">
      <label htmlFor={`contacto-${id}`}>
        {label}
        {!props.required && <span className="lp-opcional"> (opcional)</span>}
      </label>
      <input
        id={`contacto-${id}`}
        name={id}
        value={valores[id]}
        onChange={set(id)}
        aria-invalid={errores[id] ? true : undefined}
        aria-describedby={errores[id] ? `contacto-${id}-error` : undefined}
        {...props}
      />
      {errores[id] && (
        <span className="lp-field__error" id={`contacto-${id}-error`}>
          {errores[id]}
        </span>
      )}
    </div>
  );

  const enviando = estado.tipo === "enviando";

  return (
    <form className="lp-form" onSubmit={onSubmit} noValidate aria-busy={enviando}>
      <div className="lp-form__dos">
        {campo("nombre", "Nombre", { autoComplete: "name", required: true, maxLength: 120 })}
        {campo("empresa", "Empresa", { autoComplete: "organization", required: true, maxLength: 120 })}
      </div>
      <div className="lp-form__dos">
        {campo("email", "Email", {
          type: "email",
          autoComplete: "email",
          inputMode: "email",
          required: true,
          maxLength: 200,
        })}
        {campo("telefono", "WhatsApp o teléfono", {
          type: "tel",
          autoComplete: "tel",
          inputMode: "tel",
          maxLength: 40,
        })}
      </div>

      <fieldset className="lp-field lp-rangos">
        <legend>
          ¿Con cuántos fleteros trabajás?<span className="lp-opcional"> (opcional)</span>
        </legend>
        <div>
          {RANGOS_CHOFERES.map((r) => (
            <label key={r}>
              <input
                type="radio"
                name="choferes"
                value={r}
                checked={valores.choferes === r}
                onChange={set("choferes")}
              />
              <span>{r}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="lp-field">
        <label htmlFor="contacto-mensaje">
          Mensaje<span className="lp-opcional"> (opcional)</span>
        </label>
        <textarea
          id="contacto-mensaje"
          name="mensaje"
          rows={4}
          maxLength={2000}
          value={valores.mensaje}
          onChange={set("mensaje")}
          placeholder="Cuántos viajes hacés por mes y qué querés resolver."
        />
      </div>

      {/* Honeypot: invisible para personas, los bots lo completan. */}
      <div className="lp-hp" aria-hidden="true">
        <label htmlFor="contacto-sitio">Sitio web</label>
        <input id="contacto-sitio" name="sitio" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <button type="submit" className="lp-btn lp-btn--lg" disabled={enviando}>
        {enviando ? "Enviando…" : "Quiero una charla"}
      </button>

      <p className="lp-form__legal">
        Usamos tus datos sólo para contactarte. <Link href="/privacidad">Política de privacidad</Link>.
      </p>

      {estado.tipo === "fallo" && (
        <p className="lp-notice" role="alert">
          No pudimos enviar el formulario. Mandanos lo mismo por mail, ya con tus datos:{" "}
          <a className="lp-link" href={mailtoContacto(estado.contacto)}>
            escribir a {CONTACT_EMAIL}
          </a>
          .
        </p>
      )}
    </form>
  );
}

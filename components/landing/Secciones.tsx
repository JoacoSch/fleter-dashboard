import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/contacto";
import { ANTES_CON, EMPEZAR, EQUIPO, EQUIPO_INTRO, FAQ, FUNCIONES, PASOS, PRODUCTO, PROGRAMA } from "@/lib/landing";
import { CtaCharla, Encabezado, Wordmark } from "./ui";

export function AntesCon() {
  return (
    <section className="lp-sec" aria-labelledby="antes-titulo">
      <div className="lp-wrap">
        <Encabezado
          id="antes-titulo"
          titulo="La logística no debería vivir en WhatsApp."
          bajada="Llamadas, planillas y remitos que tardan días en volver. Las mismas preguntas, todos los días."
        />
        <div className="lp-antes" role="table" aria-label="Antes y con Fleter">
          <div className="lp-antes__row lp-antes__row--head" role="row">
            <span role="columnheader">La pregunta</span>
            <span role="columnheader">Hoy</span>
            <span role="columnheader">Con Fleter</span>
          </div>
          {ANTES_CON.map((f) => (
            <div className="lp-antes__row" role="row" key={f.pregunta}>
              <strong role="rowheader">{f.pregunta}</strong>
              <span role="cell" className="lp-antes__hoy">
                {f.hoy}
              </span>
              <span role="cell">{f.con}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ComoFunciona() {
  return (
    <section className="lp-sec lp-sec--alt" id="como-funciona" aria-labelledby="como-titulo">
      <div className="lp-wrap">
        <Encabezado id="como-titulo" titulo="Cuatro pasos. Cero papeles." />
        <ol className="lp-pasos">
          {PASOS.map((p, i) => (
            <li key={p.titulo}>
              <span className="lp-pasos__n lp-mono">{String(i + 1).padStart(2, "0")}</span>
              <h3>{p.titulo}.</h3>
              <p>{p.texto}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Producto() {
  return (
    <section className="lp-sec" id="producto" aria-labelledby="producto-titulo">
      <div className="lp-wrap">
        <Encabezado id="producto-titulo" titulo="Todo tu transporte. Bajo control." />
        <div className="lp-producto">
          {PRODUCTO.map((p) => (
            <article key={p.titulo} className="lp-card">
              <h3>{p.titulo}</h3>
              <p>{p.texto}</p>
              <ul className="lp-checks">
                {p.puntos.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        <h3 className="lp-h3">Y todo lo demás.</h3>
        <ul className="lp-funciones">
          {FUNCIONES.map((f) => (
            <li key={f.titulo}>
              <strong>{f.titulo}</strong>
              <span>{f.texto}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Empezar() {
  return (
    <section className="lp-sec lp-sec--alt" aria-labelledby="empezar-titulo">
      <div className="lp-wrap">
        <Encabezado id="empezar-titulo" titulo="Empezar es simple." />
        <ol className="lp-pasos lp-pasos--linea">
          {EMPEZAR.map((p, i) => (
            <li key={p.titulo}>
              <span className="lp-pasos__n lp-mono">{String(i + 1).padStart(2, "0")}</span>
              <h3>{p.titulo}.</h3>
              <p>{p.texto}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Programa() {
  return (
    <section className="lp-sec" id="primeros-clientes" aria-labelledby="programa-titulo">
      <div className="lp-wrap">
        <div className="lp-programa">
          <p className="lp-eyebrow">Primera versión</p>
          <h2 className="lp-h2" id="programa-titulo">
            Buscamos {PROGRAMA.cupos} empresas para probarla con nosotros.
          </h2>
          <ul className="lp-programa__puntos">
            {PROGRAMA.puntos.map((p) => (
              <li key={p.titulo}>
                <strong>{p.titulo}.</strong> <span>{p.texto}</span>
              </li>
            ))}
          </ul>
          <p className="lp-programa__trato">{PROGRAMA.aCambio}</p>
          <p className="lp-micro">{PROGRAMA.despues}</p>
          <CtaCharla grande />
        </div>
      </div>
    </section>
  );
}

/** Sólo aparece cuando `EQUIPO` en `lib/landing.ts` tiene gente. */
export function Equipo() {
  if (!EQUIPO.length) return null;
  return (
    <section className="lp-sec" aria-labelledby="equipo-titulo">
      <div className="lp-wrap">
        <Encabezado id="equipo-titulo" titulo="Quiénes estamos atrás." bajada={EQUIPO_INTRO || undefined} />
        <ul className="lp-equipo">
          {EQUIPO.map((p) => (
            <li key={p.nombre}>
              {p.foto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.foto} alt="" width={96} height={96} loading="lazy" />
              ) : (
                <span className="lp-equipo__ini" aria-hidden="true">
                  {p.nombre
                    .split(" ")
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join("")}
                </span>
              )}
              <strong>{p.nombre}</strong>
              <span>{p.rol}</span>
              <span className="lp-micro">{p.linea}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Faq() {
  return (
    <section className="lp-sec" id="faq" aria-labelledby="faq-titulo">
      <div className="lp-wrap lp-faq">
        <Encabezado id="faq-titulo" titulo="Preguntas frecuentes." />
        <div>
          {FAQ.map((q) => (
            <details key={q.pregunta} className="lp-faq__item">
              <summary>
                {q.pregunta}
                <span className="lp-faq__plus" aria-hidden="true" />
              </summary>
              <p>{q.respuesta}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="lp-footer">
      <div className="lp-wrap lp-footer__cta">
        <p className="lp-h2">Tu logística, de punta a punta.</p>
        <CtaCharla grande />
      </div>
      <div className="lp-wrap lp-footer__row">
        <Wordmark />
        <nav aria-label="Pie de página">
          <Link href="/login">Acceder</Link>
          <Link href="/privacidad">Privacidad</Link>
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </nav>
        <span className="lp-micro">© {new Date().getFullYear()} Fleter</span>
      </div>
    </footer>
  );
}

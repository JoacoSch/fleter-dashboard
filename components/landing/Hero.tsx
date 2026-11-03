import { CtaCharla, CtaWhatsapp } from "./ui";

const VIAJES = [
  { id: "VJ-2419", ruta: "Burzaco → Tortuguitas", estado: "En ruta", tono: "ruta" },
  { id: "VJ-2420", ruta: "Quilmes → Garín", estado: "Asignado", tono: "asignado" },
  { id: "VJ-2418", ruta: "Avellaneda → Pilar", estado: "Entregado", tono: "ok" },
];

/** Panel ilustrativo: la forma del producto, con datos de ejemplo. */
function PanelMock() {
  return (
    <figure className="lp-mock" aria-label="Ejemplo del panel de Fleter">
      <div className="lp-mock__bar" aria-hidden="true">
        <i />
        <i />
        <i />
        <span className="lp-mono">fleter · panel</span>
      </div>
      <div className="lp-mock__body">
        <dl className="lp-mock__kpis">
          <div>
            <dt>Viajes del mes</dt>
            <dd className="lp-mono">37</dd>
          </div>
          <div>
            <dt>En curso</dt>
            <dd className="lp-mono">4</dd>
          </div>
          <div>
            <dt>A horario</dt>
            <dd className="lp-mono">94 %</dd>
          </div>
        </dl>
        <div className="lp-mock__map" aria-hidden="true">
          <svg viewBox="0 0 320 120" preserveAspectRatio="none">
            <path d="M14 98 C 80 96, 96 40, 160 52 S 250 20, 306 22" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 7" />
            <path d="M14 98 C 80 96, 96 40, 160 52" fill="none" stroke="var(--lp-orange)" strokeWidth="3" strokeLinecap="round" />
            <circle cx="14" cy="98" r="5" fill="var(--lp-fg)" />
            <circle cx="160" cy="52" r="7" fill="var(--lp-orange)" className="lp-mock__dot" />
            <circle cx="306" cy="22" r="5" fill="none" stroke="var(--lp-fg)" strokeWidth="2" />
          </svg>
          <span className="lp-mock__eta lp-mono">VJ-2419 · llega 16:10</span>
        </div>
        <ul className="lp-mock__list">
          {VIAJES.map((v) => (
            <li key={v.id}>
              <span className="lp-mono">{v.id}</span>
              <span>{v.ruta}</span>
              <span className={`lp-estado lp-estado--${v.tono}`}>{v.estado}</span>
            </li>
          ))}
        </ul>
      </div>
      <figcaption className="lp-sr">Datos de ejemplo.</figcaption>
    </figure>
  );
}

export default function Hero() {
  return (
    <section className="lp-hero" aria-labelledby="hero-titulo">
      <div className="lp-wrap lp-hero__grid">
        <div className="lp-hero__copy">
          <p className="lp-eyebrow">Para PyMEs que trabajan con sus fleteros de confianza</p>
          <h1 className="lp-display" id="hero-titulo">
            Tus choferes de siempre. <span>Sin el trabajo de siempre.</span>
          </h1>
          <p className="lp-lead">
            Fleter ordena cada viaje de tu empresa: lo pedís, se lo asignás a tu chofer, lo seguís en vivo y queda
            documentado. Vos elegís con quién trabajás.
          </p>
          <div className="lp-actions">
            <CtaCharla grande />
            <CtaWhatsapp />
          </div>
          <p className="lp-micro">
            Primera versión: las primeras 10 empresas lo usan <strong>gratis 2 meses</strong>.
          </p>
        </div>
        <PanelMock />
      </div>
    </section>
  );
}

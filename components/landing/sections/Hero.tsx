import Stage from "../fx/Stage";
import EmpezarButton from "../ui/EmpezarButton";
import HeroVideo from "./HeroVideo";

/**
 * Sticky de 220vh sobre un loop de video (videos/hero-loop, HyperFrames; antes era
 * una escena 3D). El scroll sólo acerca el fondo y hace pasar del copy a la card del
 * viaje: todo con --p en CSS, sin JS. Ver .lp-hero__* en styles/landing/hero.css.
 */
export default function Hero() {
  return (
    <Stage className="lp-hero">
      <div className="lp-hero__stick">
        <div className="lp-hero__media" aria-hidden="true">
          <HeroVideo />
        </div>
        <div className="lp-hero__vignette" aria-hidden="true" />

        <div className="lp-hero__copy lp-wrap">
          <p className="lp-eyebrow">
            <i /> Logística industrial · AMBA
          </p>
          <h1 className="lp-display lp-hero__h1">
            <span className="lp-line"><span>Tus conductores</span></span>
            <span className="lp-line"><span>de siempre.</span></span>
            <span className="lp-line lp-line--accent"><span>Sin el trabajo</span></span>
            <span className="lp-line lp-line--accent"><span>de siempre.</span></span>
          </h1>
          <p className="lp-lead lp-hero__lead">
            Fleter pide, sigue, confirma y factura cada viaje de tu empresa. Vos elegís con quién
            trabajás. El resto se hace solo.
          </p>
          <div className="lp-hero__cta">
            <EmpezarButton size="lg" />
            <span className="lp-micro">Funcionando en una semana</span>
          </div>
        </div>

        <div className="lp-hero__trip" aria-hidden="true">
          <div className="lp-trip">
            <span className="lp-trip__dot" />
            <div>
              <b>VJ-2419 · En ruta</b>
              <small>Burzaco → Tortuguitas · llegada 16:10</small>
            </div>
          </div>
        </div>

        <div className="lp-hero__map" aria-hidden="true">
          <p className="lp-slogan">Tu logística, de punta a punta.</p>
        </div>

        <div className="lp-hero__scroll" aria-hidden="true">
          <span>Scroll</span>
          <i />
        </div>
      </div>
    </Stage>
  );
}

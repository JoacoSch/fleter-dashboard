import type { Metadata } from "next";
import Nav from "@/components/landing/Nav";
import { WhatsappFlotante } from "@/components/landing/ui";
import { SITE_URL } from "@/lib/landing";
import "@/styles/landing.css";

const TITULO = "Fleter — Tus choferes de siempre, sin el trabajo de siempre";
const DESCRIPCION =
  "Fleter ordena los viajes de tu PyME: los pedís, se los asignás a tus choferes, los seguís en vivo y quedan documentados.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITULO,
  description: DESCRIPCION,
  alternates: { canonical: "/" },
  openGraph: { title: TITULO, description: DESCRIPCION, siteName: "Fleter", locale: "es_AR", type: "website", url: "/" },
  twitter: { card: "summary_large_image", title: TITULO, description: DESCRIPCION },
};

/**
 * Landing pública. Tema propio (siempre oscuro, scope `.lp`): no depende del
 * conmutador del dashboard ni de `data-theme`. Sin JS de animación: todo es
 * HTML del servidor salvo el formulario de contacto.
 */
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="lp" id="top">
      <a href="#contenido" className="lp-skip">
        Saltar al contenido
      </a>
      <Nav />
      <main id="contenido">{children}</main>
      <WhatsappFlotante />
    </div>
  );
}

import Link from "next/link";
import { CtaCharla, Wordmark } from "./ui";

const LINKS = [
  { href: "/#como-funciona", label: "Cómo funciona" },
  { href: "/#producto", label: "Producto" },
  { href: "/#faq", label: "Preguntas" },
];

export default function Nav() {
  return (
    <header className="lp-nav">
      <div className="lp-wrap lp-nav__row">
        <Link href="/#top" className="lp-nav__brand" aria-label="Fleter, inicio">
          <Wordmark />
        </Link>
        <nav className="lp-nav__links" aria-label="Secciones">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="lp-nav__actions">
          <Link href="/login" className="lp-nav__login">
            Acceder
          </Link>
          <CtaCharla />
        </div>
      </div>
    </header>
  );
}

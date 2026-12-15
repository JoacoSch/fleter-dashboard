import type { CSSProperties, ReactNode } from "react";

/**
 * Recibo / ticket: tarjeta blanca con el borde de arriba y de abajo en picos (18 × 13 px), sin línea
 * entre los picos y el cuerpo, con sombra suave. Adentro, las secciones se separan con `<Corte />`.
 */
export default function Recibo({
  children,
  className,
  cuerpo,
  style,
}: {
  children: ReactNode;
  className?: string;
  /** Clase extra para el cuerpo (padding propio de cada pantalla). */
  cuerpo?: string;
  style?: CSSProperties;
}) {
  return (
    <div className={`fl-recibo${className ? ` ${className}` : ""}`} style={style}>
      <div className={`fl-recibo__cuerpo${cuerpo ? ` ${cuerpo}` : ""}`}>{children}</div>
    </div>
  );
}

/** Línea punteada entre secciones del recibo. */
export function Corte() {
  return <hr className="fl-recibo__corte" />;
}

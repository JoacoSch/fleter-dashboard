import type { CSSProperties } from "react";

/** Barra gris con brillo que se mueve, mientras falta un dato. No se escriben "completá para ver…". */
export default function Esqueleto({ ancho = "100%", alto = 12, style }: { ancho?: number | string; alto?: number; style?: CSSProperties }) {
  return <span className="fl-esq" aria-hidden="true" style={{ width: ancho, height: alto, ...style }} />;
}

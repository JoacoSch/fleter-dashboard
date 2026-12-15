"use client";

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

const ANCHO = 220;
const MARGEN = 12;

/**
 * Cartelito ⓘ: un círculo con una "i" que, al pasar el mouse o con foco, muestra un globo oscuro
 * **arriba** del ícono. Va en un portal con `position: fixed`, así queda por encima de todo y nunca
 * lo corta un contenedor con `overflow`. Cerca del borde derecho se alinea a la derecha.
 */
export default function Info({ children, etiqueta = "Más información" }: { children: ReactNode; etiqueta?: string }) {
  const id = useId();
  const ref = useRef<HTMLButtonElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  useLayoutEffect(() => {
    if (!abierto || !ref.current || !tipRef.current) return;
    const r = ref.current.getBoundingClientRect();
    const alto = tipRef.current.offsetHeight;
    let left = r.left + r.width / 2 - ANCHO / 2;
    if (left + ANCHO > window.innerWidth - MARGEN) left = r.right + 8 - ANCHO;
    left = Math.max(MARGEN, left);
    let top = r.top - alto - 8;
    // Sin lugar arriba (pegado al borde de la ventana) va abajo, para no cortarse.
    if (top < MARGEN) top = r.bottom + 8;
    setPos({ left, top });
  }, [abierto]);

  return (
    <>
      <button
        ref={ref}
        type="button"
        className="fl-info"
        aria-label={etiqueta}
        aria-describedby={abierto ? id : undefined}
        onMouseEnter={() => setAbierto(true)}
        onMouseLeave={() => setAbierto(false)}
        onFocus={() => setAbierto(true)}
        onBlur={() => setAbierto(false)}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setAbierto(true);
        }}
        onKeyDown={(e) => e.key === "Escape" && setAbierto(false)}
      >
        i
      </button>
      {abierto &&
        typeof document !== "undefined" &&
        createPortal(
          <span
            ref={tipRef}
            id={id}
            role="tooltip"
            className="fl-tip"
            style={pos ? { left: pos.left, top: pos.top } : { left: -9999, top: 0, visibility: "hidden" }}
          >
            {children}
          </span>,
          document.body
        )}
    </>
  );
}

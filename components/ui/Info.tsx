"use client";

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useCelular } from "@/hooks/useCelular";

const ANCHO = 220;
const MARGEN = 12;

/**
 * Cartelito ⓘ: un círculo con una "i" que, al pasar el mouse o con foco, muestra un globo oscuro
 * **arriba** del ícono. Va en un portal con `position: fixed`, así queda por encima de todo y nunca
 * lo corta un contenedor con `overflow`. Cerca del borde derecho se alinea a la derecha.
 *
 * En el celular (sin hover) se abre **con un toque**: el texto aparece debajo, en una caja gris, y
 * se cierra con otro toque (o tocando afuera, o al desplazar).
 */
export default function Info({ children, etiqueta = "Más información" }: { children: ReactNode; etiqueta?: string }) {
  const id = useId();
  const ref = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number; width?: number } | null>(null);
  const celular = useCelular();

  useLayoutEffect(() => {
    if (!abierto || !ref.current || !tipRef.current) return;
    if (celular) {
      const r = ref.current.getBoundingClientRect();
      const alto = tipRef.current.offsetHeight;
      let top = r.bottom + 8;
      if (top + alto > window.innerHeight - MARGEN) top = Math.max(MARGEN, r.top - alto - 8);
      setPos({ left: 16, top, width: window.innerWidth - 32 });
      return;
    }
    const r = ref.current.getBoundingClientRect();
    const alto = tipRef.current.offsetHeight;
    let left = r.left + r.width / 2 - ANCHO / 2;
    if (left + ANCHO > window.innerWidth - MARGEN) left = r.right + 8 - ANCHO;
    left = Math.max(MARGEN, left);
    let top = r.top - alto - 8;
    // Sin lugar arriba (pegado al borde de la ventana) va abajo, para no cortarse.
    if (top < MARGEN) top = r.bottom + 8;
    setPos({ left, top });
  }, [abierto, celular]);

  // Celu: se cierra tocando afuera o al desplazar (la caja es fija y quedaría flotando).
  useLayoutEffect(() => {
    if (!abierto || !celular) return;
    const cerrar = (e: Event) => {
      if (e.type === "pointerdown" && ref.current?.contains(e.target as Node)) return;
      setAbierto(false);
    };
    document.addEventListener("pointerdown", cerrar, true);
    window.addEventListener("scroll", cerrar, true);
    return () => {
      document.removeEventListener("pointerdown", cerrar, true);
      window.removeEventListener("scroll", cerrar, true);
    };
  }, [abierto, celular]);

  return (
    <>
      {/* Un span y no un <button>: el ⓘ suele ir dentro de opciones que ya son botones (vehículo, ayudantes). */}
      <span
        ref={ref}
        role="button"
        tabIndex={0}
        className="fl-info"
        aria-label={etiqueta}
        aria-describedby={abierto ? id : undefined}
        aria-expanded={celular ? abierto : undefined}
        onMouseEnter={() => !celular && setAbierto(true)}
        onMouseLeave={() => !celular && setAbierto(false)}
        onFocus={() => !celular && setAbierto(true)}
        onBlur={() => !celular && setAbierto(false)}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setAbierto((a) => (celular ? !a : true));
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") setAbierto(false);
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            e.stopPropagation();
            setAbierto((a) => (celular ? !a : true));
          }
        }}
      >
        i
      </span>
      {abierto &&
        typeof document !== "undefined" &&
        createPortal(
          <span
            ref={tipRef}
            id={id}
            role="tooltip"
            className={`fl-tip${celular ? " fl-tip--celular" : ""}`}
            style={
              pos
                ? { left: pos.left, top: pos.top, width: pos.width }
                : { left: -9999, top: 0, visibility: "hidden", width: celular ? "calc(100vw - 32px)" : undefined }
            }
          >
            {children}
          </span>,
          document.body
        )}
    </>
  );
}

"use client";

import { useEffect } from "react";

const SELECTOR = ".lp-feature__viz, .lp-funcs__panel";

/**
 * Un solo listener delegado: escribe --mx/--my en la card bajo el cursor para el
 * brillo de styles/landing/fx.css. Sin estado de React; sólo con mouse.
 */
export default function CardGlow() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const onMove = (e: PointerEvent) => {
      const card = (e.target as Element | null)?.closest<HTMLElement>(SELECTOR);
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    return () => document.removeEventListener("pointermove", onMove);
  }, []);

  return null;
}

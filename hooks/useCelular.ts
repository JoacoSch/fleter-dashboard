"use client";

import { useSyncExternalStore } from "react";

/**
 * Ancho de celular: por debajo de 760 px se dibujan los componentes del celu (barra de abajo, hojas
 * que suben, selector segmentado, ⓘ que se abren con un toque). Ver "Versión de celular" del diseño.
 *
 * En el servidor (y en la hidratación) vale `false`: la primera pintura es la de compu y React
 * cambia a la de celu enseguida, sin error de hidratación.
 */
export const MEDIA_CELULAR = "(max-width: 759px)";

function suscribir(cb: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mq = window.matchMedia(MEDIA_CELULAR);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export function useCelular(): boolean {
  return useSyncExternalStore(
    suscribir,
    () => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia(MEDIA_CELULAR).matches : false),
    () => false,
  );
}

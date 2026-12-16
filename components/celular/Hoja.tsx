"use client";

import { useEffect, useId, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Hoja que sube desde abajo (celular): para confirmar algo, invitar y las opciones de una parada.
 * Se cierra con un toque afuera o con Escape.
 */
export default function Hoja({
  abierta,
  onCerrar,
  titulo,
  children,
  acciones,
}: {
  abierta: boolean;
  onCerrar: () => void;
  titulo?: ReactNode;
  children?: ReactNode;
  /** Botones a todo el ancho, abajo. */
  acciones?: ReactNode;
}) {
  const id = useId();

  useEffect(() => {
    if (!abierta) return;
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", tecla);
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", tecla);
      document.body.style.overflow = previo;
    };
  }, [abierta, onCerrar]);

  if (!abierta || typeof document === "undefined") return null;
  return createPortal(
    <div className="fl cel-hoja__fondo" onClick={onCerrar}>
      <div
        className="cel-hoja"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titulo ? id : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        <span className="cel-hoja__manija" aria-hidden="true" />
        {titulo && (
          <h2 id={id} className="fl-titulo cel-hoja__titulo">
            {titulo}
          </h2>
        )}
        {children && <div className="cel-hoja__cuerpo">{children}</div>}
        {acciones && <div className="cel-hoja__acciones">{acciones}</div>}
      </div>
    </div>,
    document.body,
  );
}

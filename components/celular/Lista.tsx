"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Listas agrupadas en tarjetas (celular), como las apps de ajustes o de contactos. Cada fila lleva a
 * su detalle con una flecha ›.
 */
export function Grupo({ titulo, children, pie }: { titulo?: ReactNode; children: ReactNode; pie?: ReactNode }) {
  return (
    <section className="cel-grupo">
      {titulo && <h2 className="cel-grupo__titulo">{titulo}</h2>}
      <div className="cel-grupo__tarjeta">{children}</div>
      {pie && <p className="cel-grupo__pie">{pie}</p>}
    </section>
  );
}

export function Fila({
  icono,
  titulo,
  sub,
  valor,
  derecha,
  href,
  onClick,
  flecha,
  tono,
  disabled,
  ariaLabel,
}: {
  /** Avatar o ícono en un cuadradito a la izquierda. */
  icono?: ReactNode;
  titulo: ReactNode;
  sub?: ReactNode;
  /** Texto gris a la derecha ("3 activas", "34 viajes"). */
  valor?: ReactNode;
  /** Algo a la derecha (insignia, interruptor). */
  derecha?: ReactNode;
  href?: string;
  onClick?: () => void;
  /** Por defecto, hay flecha si la fila lleva a algún lado. */
  flecha?: boolean;
  tono?: "naranja" | "peligro" | "apagado";
  disabled?: boolean;
  ariaLabel?: string;
}) {
  const conFlecha = flecha ?? Boolean(href || onClick);
  const contenido = (
    <>
      {icono}
      <span className="cel-fila__texto">
        <span className="cel-fila__titulo">{titulo}</span>
        {sub && <span className="cel-fila__sub">{sub}</span>}
      </span>
      {valor != null && <span className="cel-fila__valor">{valor}</span>}
      {derecha}
      {conFlecha && <ChevronRight className="cel-fila__flecha" size={20} aria-hidden="true" />}
    </>
  );
  const clase = `cel-fila${tono ? ` cel-fila--${tono}` : ""}`;
  if (href && !disabled) {
    return (
      <Link href={href} className={clase} aria-label={ariaLabel}>
        {contenido}
      </Link>
    );
  }
  if (onClick || disabled) {
    return (
      <button type="button" className={clase} onClick={onClick} disabled={disabled} aria-label={ariaLabel}>
        {contenido}
      </button>
    );
  }
  return <div className={clase}>{contenido}</div>;
}

/** Fila de dato: etiqueta chica arriba y el valor abajo (Teléfono / +54 9 11…). */
export function Dato({ etiqueta, children, derecha }: { etiqueta: ReactNode; children: ReactNode; derecha?: ReactNode }) {
  return (
    <div className="cel-dato">
      <span className="cel-dato__texto">
        <span className="cel-dato__etiqueta">{etiqueta}</span>
        <span className="cel-dato__valor">{children}</span>
      </span>
      {derecha}
    </div>
  );
}

/** Ícono en un cuadradito naranja suave (filas de Más, lugares). */
export function IconoFila({ children, tono = "naranja" }: { children: ReactNode; tono?: "naranja" | "gris" | "lleno" }) {
  return (
    <span className={`cel-icono cel-icono--${tono}`} aria-hidden="true">
      {children}
    </span>
  );
}

/** Avatar redondo con iniciales. */
export function Avatar({ nombre, tono = "suave", grande }: { nombre: string; tono?: "suave" | "lleno" | "apagado"; grande?: boolean }) {
  const ini = nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return (
    <span className={`cel-avatar cel-avatar--${tono}${grande ? " cel-avatar--grande" : ""}`} aria-hidden="true">
      {ini}
    </span>
  );
}

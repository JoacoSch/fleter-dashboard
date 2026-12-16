"use client";

import type { ReactNode } from "react";

/**
 * Selector segmentado (celular), en lugar de la cápsula deslizante: un fondo gris claro donde la
 * opción elegida queda en blanco. Se toca y listo.
 */
export default function Segmentado<T extends string>({
  items,
  activo,
  onElegir,
  etiqueta,
  alto,
  className,
}: {
  items: { id: T; label: ReactNode; disabled?: boolean; ariaLabel?: string }[];
  activo: T | null;
  onElegir: (id: T) => void;
  etiqueta: string;
  alto?: number;
  className?: string;
}) {
  return (
    <div className={`cel-seg${className ? ` ${className}` : ""}`} role="radiogroup" aria-label={etiqueta} style={alto ? { height: alto } : undefined}>
      {items.map((it) => (
        <button
          key={it.id}
          type="button"
          role="radio"
          aria-checked={it.id === activo}
          aria-label={it.ariaLabel}
          disabled={it.disabled}
          className={`cel-seg__item${it.id === activo ? " is-activo" : ""}`}
          onClick={() => onElegir(it.id)}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

/** Chips para elegir una o varias cosas (filtros, días, tipo de carga). Muchos: se deslizan de costado. */
export function Chips({ children, deslizan, className }: { children: ReactNode; deslizan?: boolean; className?: string }) {
  return <div className={`cel-chips${deslizan ? " cel-chips--desliza" : ""}${className ? ` ${className}` : ""}`}>{children}</div>;
}

export function Chip({
  activo,
  onClick,
  children,
  disabled,
  className,
}: {
  activo: boolean;
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={activo}
      disabled={disabled}
      className={`cel-chip${activo ? " is-activo" : ""}${className ? ` ${className}` : ""}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

/** − 2 + para pisos y bultos. */
export function Contador({
  valor,
  onCambiar,
  min = 0,
  max = 99,
  etiqueta,
}: {
  valor: number;
  onCambiar: (n: number) => void;
  min?: number;
  max?: number;
  etiqueta: string;
}) {
  return (
    <div className="cel-contador" role="group" aria-label={etiqueta}>
      <button type="button" aria-label={`Menos ${etiqueta.toLowerCase()}`} disabled={valor <= min} onClick={() => onCambiar(valor - 1)}>
        −
      </button>
      <span aria-live="polite">{valor}</span>
      <button type="button" aria-label={`Más ${etiqueta.toLowerCase()}`} disabled={valor >= max} onClick={() => onCambiar(valor + 1)}>
        +
      </button>
    </div>
  );
}

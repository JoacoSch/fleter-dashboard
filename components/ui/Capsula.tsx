"use client";

import Link from "next/link";
import { useCallback, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useCelular } from "@/hooks/useCelular";

export interface ItemCapsula<T extends string> {
  id: T;
  label: ReactNode;
  /** Si viene, el ítem es un enlace (menú). Si no, un botón. */
  href?: string;
  /** Algo a la derecha del texto: número de viajes, punto de "en curso", marca de paso hecho. */
  extra?: ReactNode;
  disabled?: boolean;
  /** Nombre accesible cuando `label` no alcanza. */
  ariaLabel?: string;
}

/**
 * Cápsula deslizante: una pastilla negra marca la opción actual y **sigue al mouse** cuando pasás
 * por las otras; al salir vuelve a la actual. Se usa en el menú de arriba, los pasos de asignar,
 * los períodos de Analytics, Mañana / Tarde, los filtros y las pestañas de Equipo.
 *
 * La pastilla se ubica midiendo el ítem (no por índice × ancho), así los textos de largo distinto
 * entran igual. `ancho` fija un mínimo por ítem, como en el diseño.
 *
 * En el celular (sin mouse) se dibuja como **selector segmentado**: fondo gris claro y la opción
 * elegida en blanco, sin pastilla que persigue el dedo. El menú de arriba no se usa en el celu (va
 * la barra de abajo).
 */
export default function Capsula<T extends string>({
  items,
  activo,
  onElegir,
  ancho,
  etiqueta,
  rol = "tablist",
  className,
}: {
  items: ItemCapsula<T>[];
  /** `null` = ninguno (la pastilla sólo aparece al pasar el mouse). */
  activo: T | null;
  onElegir?: (id: T) => void;
  ancho?: number;
  etiqueta: string;
  /** `navigation` para el menú (enlaces); `tablist` o `radiogroup` para elegir. */
  rol?: "navigation" | "tablist" | "radiogroup";
  className?: string;
}) {
  const celular = useCelular();
  const refs = useRef(new Map<T, HTMLElement>());
  const [sobre, setSobre] = useState<T | null>(null);
  const [pos, setPos] = useState<{ left: number; width: number } | null>(null);
  const mostrado = sobre ?? activo;

  const medir = useCallback(() => {
    const el = mostrado != null ? refs.current.get(mostrado) : undefined;
    setPos(el ? { left: el.offsetLeft, width: el.offsetWidth } : null);
  }, [mostrado]);

  useLayoutEffect(() => {
    medir();
  }, [medir, items.length]);

  useLayoutEffect(() => {
    const el = refs.current.get(items[0]?.id);
    const padre = el?.parentElement;
    if (!padre || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => medir());
    ro.observe(padre);
    return () => ro.disconnect();
  }, [medir, items]);

  const habilitados = items.filter((i) => !i.disabled);

  function teclas(e: KeyboardEvent<HTMLElement>, id: T) {
    if (rol === "navigation") return;
    const i = habilitados.findIndex((x) => x.id === id);
    let sig: ItemCapsula<T> | undefined;
    if (e.key === "ArrowRight") sig = habilitados[(i + 1) % habilitados.length];
    else if (e.key === "ArrowLeft") sig = habilitados[(i - 1 + habilitados.length) % habilitados.length];
    else if (e.key === "Home") sig = habilitados[0];
    else if (e.key === "End") sig = habilitados[habilitados.length - 1];
    if (!sig) return;
    e.preventDefault();
    onElegir?.(sig.id);
    refs.current.get(sig.id)?.focus();
  }

  if (celular && rol !== "navigation") {
    return (
      <div className={`cel-seg${className ? ` ${className}` : ""}`} role={rol} aria-label={etiqueta}>
        {items.map((it) => (
          <button
            key={it.id}
            type="button"
            role={rol === "radiogroup" ? "radio" : "tab"}
            aria-checked={rol === "radiogroup" ? it.id === activo : undefined}
            aria-selected={rol === "tablist" ? it.id === activo : undefined}
            aria-label={it.ariaLabel}
            disabled={it.disabled}
            className={`cel-seg__item${it.id === activo ? " is-activo" : ""}`}
            onClick={() => onElegir?.(it.id)}
          >
            {it.label}
            {it.extra}
          </button>
        ))}
      </div>
    );
  }

  const Contenedor = rol === "navigation" ? "nav" : "div";
  return (
    <Contenedor
      className={`fl-capsula${className ? ` ${className}` : ""}`}
      aria-label={etiqueta}
      role={rol === "navigation" ? undefined : rol}
      onMouseLeave={() => setSobre(null)}
    >
      <span
        aria-hidden="true"
        className="fl-capsula__pastilla"
        style={pos ? { left: pos.left, width: pos.width, opacity: 1 } : { opacity: 0 }}
      />
      {items.map((it) => {
        const esActivo = it.id === activo;
        const clase = `fl-capsula__item${it.id === mostrado ? " is-sobre" : ""}${esActivo ? " is-activo" : ""}`;
        const comunes = {
          ref: (el: HTMLElement | null) => {
            if (el) refs.current.set(it.id, el);
            else refs.current.delete(it.id);
          },
          className: clase,
          style: ancho ? { minWidth: ancho } : undefined,
          onMouseEnter: () => !it.disabled && setSobre(it.id),
          onFocus: () => !it.disabled && setSobre(it.id),
          onBlur: () => setSobre(null),
          "aria-label": it.ariaLabel,
        };
        const contenido = (
          <>
            {it.label}
            {it.extra}
          </>
        );
        if (it.href && !it.disabled) {
          return (
            <Link key={it.id} href={it.href} aria-current={esActivo ? "page" : undefined} {...comunes}>
              {contenido}
            </Link>
          );
        }
        if (rol === "navigation") {
          return (
            <span key={it.id} aria-disabled="true" {...comunes}>
              {contenido}
            </span>
          );
        }
        return (
          <button
            key={it.id}
            type="button"
            role={rol === "radiogroup" ? "radio" : "tab"}
            aria-checked={rol === "radiogroup" ? esActivo : undefined}
            aria-selected={rol === "tablist" ? esActivo : undefined}
            tabIndex={esActivo || (activo === null && it === habilitados[0]) ? 0 : -1}
            disabled={it.disabled}
            onClick={() => onElegir?.(it.id)}
            onKeyDown={(e) => teclas(e, it.id)}
            {...comunes}
          >
            {contenido}
          </button>
        );
      })}
    </Contenedor>
  );
}

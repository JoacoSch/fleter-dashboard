"use client";

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown } from "lucide-react";

export interface OpcionSelect<V extends string | number> {
  value: V;
  label: string;
  /** Texto secundario, a la derecha de la etiqueta. */
  detalle?: string;
}

/**
 * Selector propio, en lugar del `<select>` nativo: el del navegador no sigue el
 * sistema de diseño (ni el tema oscuro) y en cada sistema operativo se ve distinto.
 * Mismo patrón que el desplegable de hora de `SelectorFecha` (botón + `listbox`).
 *
 * Teclado: flechas para moverse, Enter o espacio para elegir, Escape para cerrar.
 */
export default function Select<V extends string | number>({
  value,
  onChange,
  opciones,
  placeholder = "Elegí una opción…",
  id,
  ariaLabel,
  required,
  disabled,
  className,
}: {
  /** `""` = nada elegido todavía. */
  value: V | "";
  onChange: (v: V) => void;
  opciones: OpcionSelect<V>[];
  placeholder?: string;
  id?: string;
  ariaLabel?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(-1);
  const ref = useRef<HTMLDivElement>(null);
  const listaId = useId();
  const elegida = opciones.find((o) => o.value === value);

  const cerrar = useCallback(() => setAbierto(false), []);

  useEffect(() => {
    if (!abierto) return;
    function afuera(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) cerrar();
    }
    document.addEventListener("mousedown", afuera);
    return () => document.removeEventListener("mousedown", afuera);
  }, [abierto, cerrar]);

  // La opción activa queda a la vista al moverse con el teclado.
  useEffect(() => {
    if (!abierto || activo < 0) return;
    ref.current?.querySelector(`[data-idx="${activo}"]`)?.scrollIntoView({ block: "nearest" });
  }, [abierto, activo]);

  function abrir() {
    setActivo(Math.max(0, opciones.findIndex((o) => o.value === value)));
    setAbierto(true);
  }

  function elegir(v: V) {
    onChange(v);
    setAbierto(false);
  }

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === "Escape") {
      if (abierto) e.preventDefault();
      setAbierto(false);
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!abierto) return abrir();
      const paso = e.key === "ArrowDown" ? 1 : -1;
      setActivo((i) => Math.min(opciones.length - 1, Math.max(0, i + paso)));
      return;
    }
    if ((e.key === "Enter" || e.key === " ") && abierto) {
      e.preventDefault();
      if (opciones[activo]) elegir(opciones[activo].value);
    }
  }

  return (
    <div className={`select${className ? ` ${className}` : ""}`} ref={ref}>
      <button
        type="button"
        id={id}
        className={`select__trigger${abierto ? " is-open" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-controls={listaId}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => (abierto ? setAbierto(false) : abrir())}
        onKeyDown={onKeyDown}
      >
        <span className={`select__value${elegida ? "" : " is-placeholder"}`}>
          {elegida ? elegida.label : placeholder}
        </span>
        <ChevronDown size={16} className="select__chevron" />
      </button>

      {/* Espejo para la validación nativa: un botón no puede ser `required` (ver SelectorFecha). */}
      {required && (
        <input
          className="fecha__nativo"
          tabIndex={-1}
          aria-hidden="true"
          required
          value={value === "" ? "" : String(value)}
          onChange={() => {}}
          onFocus={abrir}
        />
      )}

      {abierto && (
        <div className="select__pop" role="listbox" id={listaId} aria-label={ariaLabel}>
          {opciones.length === 0 && <p className="select__vacio">No hay opciones</p>}
          {opciones.map((o, i) => {
            const sel = o.value === value;
            return (
              <button
                key={String(o.value)}
                type="button"
                role="option"
                aria-selected={sel}
                data-idx={i}
                className={`select__opcion${sel ? " is-selected" : ""}${i === activo ? " is-active" : ""}`}
                onMouseEnter={() => setActivo(i)}
                onClick={() => elegir(o.value)}
              >
                <span className="select__opcion-label">{o.label}</span>
                {o.detalle && <span className="select__opcion-detalle">{o.detalle}</span>}
                {sel && <Check size={14} className="select__check" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

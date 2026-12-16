"use client";

/** Interruptor (naranja cuando está activo). `etiqueta` es el nombre accesible. */
export default function Interruptor({
  activo,
  onCambiar,
  etiqueta,
  disabled,
}: {
  activo: boolean;
  onCambiar: (v: boolean) => void;
  etiqueta: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      aria-label={etiqueta}
      disabled={disabled}
      className="fl-interruptor"
      onClick={() => onCambiar(!activo)}
    />
  );
}

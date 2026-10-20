"use client";

import { useState, type ReactNode } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

export type TipoAviso = "error" | "warn" | "ok" | "info";

const ICONO = { error: AlertCircle, warn: AlertTriangle, ok: CheckCircle2, info: Info };

/**
 * Mensaje de la app (error, aviso, confirmación). Reemplaza a `.error-banner`,
 * `.auth-error` y `.error-text`, que eran tres estilos distintos para lo mismo.
 *
 * Todos se pueden cerrar. Si el padre no maneja el cierre (`onCerrar`), lo
 * esconde el propio componente; un mensaje nuevo vuelve a aparecer porque el
 * padre lo monta de nuevo (`{error && <Aviso>…}`).
 */
export default function Aviso({
  tipo = "error",
  titulo,
  children,
  onCerrar,
  accion,
  className,
}: {
  tipo?: TipoAviso;
  titulo?: ReactNode;
  children?: ReactNode;
  onCerrar?: () => void;
  /** Botón o link a la derecha del texto (p. ej. "Reintentar"). */
  accion?: ReactNode;
  className?: string;
}) {
  const [cerrado, setCerrado] = useState(false);
  if (cerrado) return null;
  const Icono = ICONO[tipo];

  return (
    <div className={`aviso aviso--${tipo}${className ? ` ${className}` : ""}`} role={tipo === "error" ? "alert" : "status"}>
      <Icono size={16} className="aviso__icono" aria-hidden />
      <div className="aviso__cuerpo">
        {titulo && <p className="aviso__titulo">{titulo}</p>}
        {children && <div className="aviso__texto">{children}</div>}
      </div>
      {accion && <div className="aviso__accion">{accion}</div>}
      <button
        type="button"
        className="aviso__cerrar"
        aria-label="Cerrar mensaje"
        onClick={() => (onCerrar ? onCerrar() : setCerrado(true))}
      >
        <X size={14} />
      </button>
    </div>
  );
}

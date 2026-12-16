"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { BarChart3, ChevronLeft, MapPin, MoreHorizontal, Newspaper, Plus, X } from "lucide-react";
import type { ReactNode } from "react";
import Isotipo from "@/components/Isotipo";

/**
 * Barra de arriba (celular): el título de la pantalla, la flecha para volver en las de detalle y, a
 * veces, una acción a la derecha ("+ Invitar").
 */
export function BarraArriba({
  titulo,
  sub,
  volver,
  onVolver,
  accion,
  logo,
}: {
  titulo: ReactNode;
  sub?: ReactNode;
  /** Ruta a la que vuelve la flecha. Sin `volver` ni `onVolver` no hay flecha. */
  volver?: string;
  onVolver?: () => void;
  accion?: ReactNode;
  /** El isotipo a la izquierda (Inicio y Más). */
  logo?: boolean;
}) {
  const router = useRouter();
  return (
    <header className="cel-arriba">
      {logo && <Isotipo className="cel-arriba__iso" />}
      {(volver || onVolver) && (
        <button
          type="button"
          className="cel-arriba__volver"
          aria-label="Volver"
          onClick={() => (onVolver ? onVolver() : volver === "back" ? router.back() : router.push(volver!))}
        >
          <ChevronLeft size={26} strokeWidth={2.2} />
        </button>
      )}
      <div className="cel-arriba__textos">
        <h1 className="fl-titulo cel-arriba__titulo">{titulo}</h1>
        {sub && <span className="cel-arriba__sub">{sub}</span>}
      </div>
      {accion}
    </header>
  );
}

/** Botón chico naranja de la barra de arriba ("+ Invitar"). */
export function AccionArriba({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" className="cel-arriba__accion" onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

/** Botones flotantes sobre el mapa (asignar en el celu): ✕ para salir y el título. */
export function BarraMapa({ titulo, onSalir }: { titulo: ReactNode; onSalir: () => void }) {
  return (
    <div className="cel-mapa-arriba">
      <button type="button" className="cel-mapa-arriba__salir" aria-label="Salir" onClick={onSalir}>
        <X size={24} strokeWidth={2.4} />
      </button>
      <span className="fl-titulo cel-mapa-arriba__titulo">{titulo}</span>
    </div>
  );
}

export type LugarBarraAbajo = "inicio" | "viajes" | "en-curso" | "mas" | null;

/**
 * Barra de abajo (celular), con 5 lugares: Inicio, Viajes (con el número), **Asignar** (el botón
 * naranja del medio, un poco más arriba), En curso (con un punto si hay) y Más.
 */
export function BarraAbajo({
  activo,
  totalViajes,
  hrefEnCurso,
  hayEnCurso,
  puedeAsignar,
  verAnalytics,
  verViajes,
}: {
  activo: LugarBarraAbajo;
  totalViajes: number;
  hrefEnCurso: string;
  hayEnCurso: boolean;
  puedeAsignar: boolean;
  verAnalytics: boolean;
  verViajes: boolean;
}) {
  const item = (id: Exclude<LugarBarraAbajo, null>, href: string, label: string, icono: ReactNode, extra?: ReactNode, ok = true) =>
    ok ? (
      <Link href={href} className={`cel-abajo__item${activo === id ? " is-activo" : ""}`} aria-current={activo === id ? "page" : undefined}>
        {icono}
        <span>{label}</span>
        {extra}
      </Link>
    ) : (
      <span className="cel-abajo__item is-apagado" aria-disabled="true">
        {icono}
        <span>{label}</span>
      </span>
    );

  return (
    <nav className="cel-abajo" aria-label="Principal">
      {item("inicio", "/panel", "Inicio", <BarChart3 size={24} />, undefined, verAnalytics)}
      {item(
        "viajes",
        "/viajes",
        "Viajes",
        <Newspaper size={24} />,
        totalViajes > 0 ? <span className="cel-abajo__badge">{totalViajes}</span> : undefined,
        verViajes,
      )}
      {puedeAsignar ? (
        <Link href="/pedir-viaje" className="cel-abajo__asignar" aria-label="Asignar un viaje">
          <span className="cel-abajo__mas">
            <Plus size={28} strokeWidth={2.6} />
          </span>
          <span>Asignar</span>
        </Link>
      ) : (
        <span />
      )}
      {item(
        "en-curso",
        hrefEnCurso,
        "En curso",
        <MapPin size={24} />,
        hayEnCurso ? <span className="cel-abajo__punto" aria-label="Hay viajes en curso" /> : undefined,
        verViajes,
      )}
      {item("mas", "/mas", "Más", <MoreHorizontal size={24} />)}
    </nav>
  );
}

/** Botón principal a todo el ancho, fijo abajo cuando la pantalla es un formulario. */
export function PieFijo({ children }: { children: ReactNode }) {
  return <div className="cel-pie">{children}</div>;
}

/**
 * Pantalla de detalle que tapa todo (incluida la barra de abajo), entra deslizándose desde la
 * derecha: la ficha de un chofer, los permisos de un miembro, editar tus datos.
 */
export function PaginaCelular({ children }: { children: ReactNode }) {
  return <div className="fl cel-pagina">{children}</div>;
}

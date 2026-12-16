"use client";

import type { ReactNode } from "react";
import { BarraMapa, PieFijo } from "@/components/celular/Barras";
import { Chip, Chips } from "@/components/celular/Segmentado";

/**
 * Asignar, editar y programar una serie en el celu: el mapa arriba y, abajo, una hoja con los pasos
 * de a uno ("PASO 2 DE 5", "← Anterior") y el botón principal fijo al pie.
 */
export function PasosCelular({
  titulo,
  onSalir,
  mapa,
  n,
  total,
  pregunta,
  onAnterior,
  claveCuerpo,
  arriba,
  children,
  pie,
}: {
  titulo: ReactNode;
  onSalir: () => void;
  mapa: ReactNode;
  /** Paso actual (1..total). Sin `n` (Revisar) no hay barra de progreso. */
  n: number | null;
  total: number;
  pregunta: ReactNode;
  onAnterior?: () => void;
  /** Cambia con el paso: la hoja entra deslizándose. */
  claveCuerpo: string;
  /** Avisos arriba de la pregunta (suspendida, ya confirmado…). */
  arriba?: ReactNode;
  children: ReactNode;
  pie: ReactNode;
}) {
  return (
    <div className="fl fl-pantalla cel-as">
      <div className="cel-as__mapa">
        {mapa}
        <BarraMapa titulo={titulo} onSalir={onSalir} />
      </div>
      <section className="cel-as__hoja" aria-live="polite">
        <span className="cel-as__manija" aria-hidden="true" />
        {n != null && (
          <div className="cel-as__progreso" aria-hidden="true">
            <span style={{ width: `${(100 * n) / total}%` }} />
          </div>
        )}
        <div className="cel-as__cabeza">
          <span className="cel-as__paso">{n != null ? `Paso ${n} de ${total}` : "Revisá y confirmá"}</span>
          {onAnterior && (
            <button type="button" className="cel-as__ant" onClick={onAnterior}>
              ← Anterior
            </button>
          )}
        </div>
        {arriba}
        <h2 className="fl-titulo cel-as__preg">{pregunta}</h2>
        <div className="cel-as__cuerpo fl-desliza" key={claveCuerpo}>
          {children}
        </div>
      </section>
      <PieFijo>{pie}</PieFijo>
    </div>
  );
}

const DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

function sumarDias(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const f = new Date(Date.UTC(y, m - 1, d + n));
  return f.toISOString().slice(0, 10);
}

/** "Hoy", "Mañana", "Mié 17". */
export function etiquetaDia(iso: string, hoy: string): string {
  if (iso === hoy) return "Hoy";
  if (iso === sumarDias(hoy, 1)) return "Mañana";
  const [y, m, d] = iso.split("-").map(Number);
  return `${DIAS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${d}`;
}

/** Los próximos `cuantos` días como chips que se deslizan (los que no se pueden, no aparecen). */
export function DiasChips({
  fecha,
  hoy,
  habilitado,
  onElegir,
  cuantos = 30,
}: {
  fecha: string | null;
  hoy: string;
  habilitado: (f: string) => boolean;
  onElegir: (f: string) => void;
  cuantos?: number;
}) {
  const dias = Array.from({ length: cuantos }, (_, i) => sumarDias(hoy, i)).filter(habilitado);
  return (
    <Chips deslizan>
      {dias.map((f) => (
        <Chip key={f} activo={fecha === f} onClick={() => onElegir(f)}>
          {etiquetaDia(f, hoy)}
        </Chip>
      ))}
    </Chips>
  );
}

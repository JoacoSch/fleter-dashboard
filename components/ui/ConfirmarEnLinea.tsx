"use client";

import type { ReactNode } from "react";
import { useCelular } from "@/hooks/useCelular";
import Hoja from "@/components/celular/Hoja";

/**
 * Paso de confirmación en línea (sin modal) para las acciones de peligro: el texto de lo que va a
 * pasar y los botones Confirmar / Cancelar. En el celular es una hoja que sube desde abajo.
 */
export default function ConfirmarEnLinea({
  titulo,
  children,
  confirmar,
  onConfirmar,
  onCancelar,
  ocupado,
  deshabilitado,
}: {
  titulo: ReactNode;
  children?: ReactNode;
  confirmar: string;
  onConfirmar: () => void;
  onCancelar: () => void;
  ocupado?: boolean;
  deshabilitado?: boolean;
}) {
  const celular = useCelular();
  if (celular) {
    return (
      <Hoja
        abierta
        onCerrar={() => !ocupado && onCancelar()}
        titulo={titulo}
        acciones={
          <>
            <button type="button" className="fl-btn fl-btn--peligro fl-btn--grande fl-btn--ancho" onClick={onConfirmar} disabled={ocupado || deshabilitado}>
              {ocupado ? "Un momento…" : confirmar}
            </button>
            <button type="button" className="fl-btn fl-btn--secundario fl-btn--grande fl-btn--ancho" onClick={onCancelar} disabled={ocupado}>
              Cancelar
            </button>
          </>
        }
      >
        {children}
      </Hoja>
    );
  }
  return (
    <div className="fl-confirmar" role="alertdialog" aria-label={typeof titulo === "string" ? titulo : undefined}>
      <span className="fl-confirmar__titulo">{titulo}</span>
      {children}
      <div className="fl-confirmar__acciones">
        <button type="button" className="fl-btn fl-btn--peligro fl-btn--chico" onClick={onConfirmar} disabled={ocupado || deshabilitado}>
          {ocupado ? "Un momento…" : confirmar}
        </button>
        <button type="button" className="fl-btn fl-btn--secundario fl-btn--chico" onClick={onCancelar} disabled={ocupado}>
          Cancelar
        </button>
      </div>
    </div>
  );
}

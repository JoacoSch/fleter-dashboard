"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { fmtDate } from "@/lib/utils";
import type { InvitacionCreada } from "@/lib/types-pyme";
import Aviso from "@/components/Aviso";

/** El código se muestra una sola vez: el backend no lo guarda en claro ni lo puede devolver de nuevo. */
export default function CodigoInvitacion({
  invitacion,
  onCerrar,
}: {
  invitacion: InvitacionCreada;
  onCerrar: () => void;
}) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(invitacion.codigo);
      setCopiado(true);
    } catch {
      setCopiado(false);
    }
  }

  return (
    <div className="card card--destacada">
      <p className="metric__label card-section-label">
        Código para {invitacion.tipo === "CHOFER" ? "un chofer" : "un miembro"}
      </p>
      <p className="input--mono" style={{ fontSize: 28, letterSpacing: ".08em", fontWeight: 600 }}>
        {invitacion.codigo}
      </p>
      <Aviso tipo="warn" className="mt-16 mb-18">
        Copialo ahora: <strong>no se vuelve a mostrar</strong>. Sirve una sola vez y vence el{" "}
        {fmtDate(invitacion.fecha_vencimiento)}.
      </Aviso>
      <div className="cluster">
        <button type="button" className="btn btn--primary" onClick={copiar}>
          {copiado ? <Check size={14} /> : <Copy size={14} />} {copiado ? "Copiado" : "Copiar código"}
        </button>
        <button type="button" className="btn btn--ghost" onClick={onCerrar}>
          Listo
        </button>
      </div>
    </div>
  );
}

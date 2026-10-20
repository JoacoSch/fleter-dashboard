"use client";

import { useState, type FormEvent } from "react";
import { apiPyme } from "@/lib/api-pyme";
import { mensajeCanje } from "@/lib/canje";
import { codigoCompleto, formatCodigoInvitacion } from "@/lib/pyme";
import Aviso from "@/components/Aviso";

/** El chofer se vincula a una PyME con el código que le pasó un miembro. */
export default function CanjearCodigo({ onListo }: { onListo: (pyme: string) => void | Promise<void> }) {
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function canjear(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const r = await apiPyme.canjear(codigo);
      setCodigo("");
      await onListo(r.organizacion.nombre);
    } catch (err) {
      setError(mensajeCanje(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={canjear} className="card card--form" style={{ maxWidth: 480 }}>
      <p className="card-title">Vincularme a una PyME</p>
      <p className="card-sub">Ingresá el código que te pasó la PyME. Sirve una sola vez y vence a las 72 horas.</p>
      <div className="field" style={{ marginTop: 16 }}>
        <label className="metric__label" htmlFor="codigo-chofer">Código de invitación</label>
        <input
          id="codigo-chofer"
          className="input input--mono"
          placeholder="XXXXX-XXXXX"
          autoComplete="off"
          value={codigo}
          onChange={(e) => setCodigo(formatCodigoInvitacion(e.target.value))}
        />
      </div>
      {error && <Aviso className="mt-16">{error}</Aviso>}
      <button type="submit" className="btn btn--primary mt-16" disabled={loading || !codigoCompleto(codigo)}>
        {loading ? "Verificando..." : "Vincularme"}
      </button>
    </form>
  );
}

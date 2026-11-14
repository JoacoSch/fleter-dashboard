"use client";

import { useEffect, useState } from "react";
import { apiPyme } from "@/lib/api-pyme";
import { formatARS, fmtDate } from "@/lib/utils";
import { METODO_PAGO_LABEL } from "@/lib/precio-v2";
import type { MetodoPago, PrecioPagadoBody, PrecioPagadoRespuesta } from "@/lib/types-pyme";
import Select from "@/components/Select";
import Aviso from "@/components/Aviso";

const METODOS: MetodoPago[] = ["TRANSFERENCIA", "EFECTIVO", "OTRO"];
const MONTO_MAX = 100_000_000; // FEEDBACK_PRECIO_MONTO_MAX del backend

/**
 * Feedback del precio pagado (Precio v2): la PyME cuenta cuánto le pagó al chofer, para que el
 * backend recalibre la fórmula. Sólo viajes FINALIZADO, editable hasta 30 días después del fin.
 * No es una liquidación ni un pago: es un dato que se carga.
 */
export default function PrecioPagadoCard({ orgId, idViaje }: { orgId: number; idViaje: number }) {
  const [data, setData] = useState<PrecioPagadoRespuesta | null>(null);
  const [editando, setEditando] = useState(false);
  const [monto, setMonto] = useState("");
  const [incluyeIva, setIncluyeIva] = useState<number>(0);
  const [peajes, setPeajes] = useState("");
  const [metodo, setMetodo] = useState<MetodoPago | "">("");
  const [ayudantes, setAyudantes] = useState("");
  const [comentario, setComentario] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  useEffect(() => {
    apiPyme
      .precioPagado(orgId, idViaje)
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : "No se pudo cargar el precio pagado"));
  }, [orgId, idViaje]);

  function abrir() {
    const p = data?.precio_pagado;
    setMonto(p ? String(p.monto) : "");
    setIncluyeIva(p?.incluye_iva ? 1 : 0);
    setPeajes(p?.monto_peajes != null ? String(p.monto_peajes) : "");
    setMetodo(p?.metodo_pago ?? "");
    setAyudantes(p?.ayudantes_reales != null ? String(p.ayudantes_reales) : "");
    setComentario(p?.comentario ?? "");
    setError(null);
    setOk(null);
    setEditando(true);
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const m = Number(monto.trim());
    if (!Number.isInteger(m) || m <= 0) return setError("El monto tiene que ser un número entero mayor a 0, en pesos.");
    if (m > MONTO_MAX) return setError(`El monto puede ser como máximo ${formatARS(MONTO_MAX)}.`);
    const body: PrecioPagadoBody = { monto: m, incluye_iva: incluyeIva === 1 };
    if (peajes.trim()) {
      const n = Number(peajes.trim());
      if (!Number.isInteger(n) || n < 0) return setError("Los peajes tienen que ser un número entero, en pesos.");
      body.monto_peajes = n;
    }
    if (metodo) body.metodo_pago = metodo;
    if (ayudantes.trim()) {
      const n = Number(ayudantes.trim());
      if (!Number.isInteger(n) || n < 0 || n > 10) return setError("Los ayudantes van de 0 a 10.");
      body.ayudantes_reales = n;
    }
    if (comentario.trim()) body.comentario = comentario.trim();

    setEnviando(true);
    try {
      const r = await apiPyme.cargarPrecioPagado(orgId, idViaje, body);
      setData(r);
      setEditando(false);
      setOk(r.creado ? "Gracias: guardamos lo que le pagaste." : "Actualizamos lo que le pagaste.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar el precio pagado");
    } finally {
      setEnviando(false);
    }
  }

  if (!data && !error) return <div className="card skeleton" style={{ height: 120 }} />;
  const p = data?.precio_pagado;

  return (
    <div className="card">
      <p className="card-title">¿Cuánto le pagaste al chofer?</p>
      <p className="card-sub">
        Nos ayuda a ajustar los precios estimados. No es un pago ni una factura.
        {data?.editable_hasta && data.editable ? ` Podés cargarlo hasta el ${fmtDate(data.editable_hasta)}.` : ""}
      </p>

      {!editando && p && (
        <div className="kv-grid">
          <div className="kv"><span>Monto</span><strong>{formatARS(p.monto)} {p.incluye_iva ? "con IVA" : "sin IVA"}</strong></div>
          <div className="kv"><span>Peajes</span><strong>{p.monto_peajes != null ? formatARS(p.monto_peajes) : "—"}</strong></div>
          <div className="kv"><span>Medio de pago</span><strong>{p.metodo_pago ? METODO_PAGO_LABEL[p.metodo_pago] : "—"}</strong></div>
          <div className="kv"><span>Ayudantes</span><strong>{p.ayudantes_reales ?? "—"}</strong></div>
          {p.comentario && <div className="kv"><span>Comentario</span><strong className="kv__texto">{p.comentario}</strong></div>}
        </div>
      )}
      {!editando && data && !data.editable && !p && <p className="note">Venció el plazo para cargarlo (30 días desde el fin del viaje).</p>}
      {!editando && data?.editable && (
        <button type="button" className={`btn${p ? "" : " btn--primary"}`} style={{ marginTop: 12 }} onClick={abrir}>
          {p ? "Corregir" : "Cargar lo que pagué"}
        </button>
      )}

      {editando && (
        <form onSubmit={guardar} className="stack stack--tight">
          <div className="form-row">
            <div>
              <label className="metric__label" htmlFor="pp-monto">Monto ($)</label>
              <input id="pp-monto" className="input" inputMode="numeric" value={monto} onChange={(e) => setMonto(e.target.value)} required />
            </div>
            <div>
              <label className="metric__label" htmlFor="pp-iva">IVA</label>
              <Select
                id="pp-iva"
                value={incluyeIva}
                onChange={setIncluyeIva}
                opciones={[{ value: 0, label: "No incluye IVA" }, { value: 1, label: "Incluye IVA" }]}
              />
            </div>
          </div>
          <div className="form-row">
            <div>
              <label className="metric__label" htmlFor="pp-peajes">Peajes pagados ($, opcional)</label>
              <input id="pp-peajes" className="input" inputMode="numeric" value={peajes} onChange={(e) => setPeajes(e.target.value)} />
            </div>
            <div>
              <label className="metric__label" htmlFor="pp-metodo">Medio de pago (opcional)</label>
              <Select
                id="pp-metodo"
                value={metodo}
                placeholder="Sin indicar"
                onChange={setMetodo}
                opciones={METODOS.map((m) => ({ value: m, label: METODO_PAGO_LABEL[m] }))}
              />
            </div>
          </div>
          <div className="form-row">
            <div>
              <label className="metric__label" htmlFor="pp-ayudantes">Ayudantes que fueron (opcional)</label>
              <input id="pp-ayudantes" className="input" inputMode="numeric" value={ayudantes} onChange={(e) => setAyudantes(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="metric__label" htmlFor="pp-comentario">Comentario (opcional)</label>
            <textarea id="pp-comentario" className="input" rows={2} maxLength={500} value={comentario} onChange={(e) => setComentario(e.target.value)} />
          </div>
          {p && <p className="note">Al guardar se reemplaza lo anterior: lo que dejes vacío queda sin dato.</p>}
          <div className="cluster">
            <button type="submit" className="btn btn--primary" disabled={enviando}>{enviando ? "Guardando..." : "Guardar"}</button>
            <button type="button" className="btn btn--ghost" onClick={() => setEditando(false)}>Cancelar</button>
          </div>
        </form>
      )}
      {ok && <p className="note">{ok}</p>}
      {error && <Aviso onCerrar={() => setError(null)}>{error}</Aviso>}
    </div>
  );
}

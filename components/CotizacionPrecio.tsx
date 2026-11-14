"use client";

import { useState } from "react";
import { apiPyme } from "@/lib/api-pyme";
import { formatARS } from "@/lib/utils";
import { FUENTE_PEAJES_LABEL } from "@/lib/precio-v2";
import type { EstimacionPrecio, EstimarPrecioBody } from "@/lib/types-pyme";
import DesglosePrecio from "@/components/DesglosePrecio";
import Aviso from "@/components/Aviso";

/**
 * Cotización del Precio v2 antes de asignar: `POST .../viajes/estimar-precio` (no crea nada). El precio
 * lo calcula el backend; acá sólo se muestra. Se pide a mano (botón) porque comparte el rate limit de
 * rutas con crear y editar: no se cotiza en cada tecla.
 *
 * `body` en `null` = el formulario todavía no alcanza para cotizar (faltan paradas o hay errores).
 */
export default function CotizacionPrecio({
  orgId,
  body,
  nota,
}: {
  orgId: number | null | undefined;
  body: EstimarPrecioBody | null;
  /** Texto bajo el total (p. ej. en una serie: "por viaje"). */
  nota?: string;
}) {
  const [cotizacion, setCotizacion] = useState<EstimacionPrecio | null>(null);
  const [claveCotizada, setClaveCotizada] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clave = body ? JSON.stringify(body) : null;
  const vieja = cotizacion != null && clave !== claveCotizada;

  async function cotizar() {
    if (orgId == null || !body) return;
    setCargando(true);
    setError(null);
    try {
      setCotizacion(await apiPyme.estimarPrecio(orgId, body));
      setClaveCotizada(clave);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo calcular el precio.");
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className={`cotizacion${vieja ? " cotizacion--vieja" : ""}`}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <p className="metric__label">Precio estimado</p>
          {cotizacion ? (
            <>
              <p className="cotizacion__total">{formatARS(cotizacion.total)}</p>
              <p className="cotizacion__rango">
                Entre {formatARS(cotizacion.bajo)} y {formatARS(cotizacion.alto)}
                {nota ? ` · ${nota}` : ""}
                {cotizacion.desglose.factura_a ? " · con IVA" : ""}
                {cotizacion.peajes.usados > 0 ? ` · peajes ${FUENTE_PEAJES_LABEL[cotizacion.peajes.fuente]}` : ""}
              </p>
            </>
          ) : (
            <p className="cotizacion__rango">Completá el recorrido y pedí la cotización antes de asignar.</p>
          )}
        </div>
        <button type="button" className="btn" onClick={cotizar} disabled={cargando || !body || orgId == null}>
          {cargando ? "Calculando..." : cotizacion ? (vieja ? "Volver a cotizar" : "Recalcular") : "Ver precio estimado"}
        </button>
      </div>
      {vieja && <p className="note">Cambiaste datos del viaje: este precio ya no corresponde.</p>}
      {cotizacion?.peajes.error && (
        <p className="note">No pudimos consultar los peajes: el precio no los incluye, salvo que los declares.</p>
      )}
      {cotizacion && (
        <details className="form-details">
          <summary>Cómo se calcula</summary>
          <div style={{ marginTop: 8 }}>
            <DesglosePrecio d={cotizacion.desglose} />
          </div>
        </details>
      )}
      {error && <Aviso onCerrar={() => setError(null)}>{error}</Aviso>}
    </div>
  );
}

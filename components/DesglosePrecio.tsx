import { formatARS } from "@/lib/utils";
import { formatHoras } from "@/lib/viajes";
import { FUENTE_KM_LABEL, FUENTE_PEAJES_LABEL, SERVICIO_LABEL } from "@/lib/precio-v2";
import type { DesglosePrecioV2 } from "@/lib/types-pyme";

/**
 * Desglose del Precio v2 tal como lo manda el backend. No se recalcula nada: cada fila es un campo del
 * desglose, y las que valen 0 no se muestran.
 */
export default function DesglosePrecio({ d, conTotal = true }: { d: DesglosePrecioV2; conTotal?: boolean }) {
  const filas: { label: string; sub?: string; monto: number }[] = [];
  const porTiempo = d.regimen === "TIEMPO";
  filas.push(
    porTiempo
      ? {
          label: `${SERVICIO_LABEL[d.servicio]} por tiempo`,
          // Facturables = el mínimo del servicio o las horas subidas a la media hora (lo decide el backend).
          sub: `${formatHoras(d.horas_facturables)} facturables${d.horas !== d.horas_facturables ? ` · ${formatHoras(d.horas)} de recorrido` : ""}`,
          monto: d.tiempo_base,
        }
      : {
          label: `${SERVICIO_LABEL[d.servicio]} por distancia`,
          sub: `${d.km_ida.toLocaleString("es-AR", { maximumFractionDigits: 1 })} km de ida · por tiempo daba ${formatARS(d.tiempo)}`,
          monto: d.distancia,
        }
  );
  if (porTiempo && d.costo_ayudantes > 0) {
    filas.push({ label: d.ayudantes === 1 ? "1 ayudante" : `${d.ayudantes} ayudantes`, monto: d.costo_ayudantes });
  }
  if (d.recargo_provincia > 0) filas.push({ label: "Recargo por provincia", sub: "Alguna parada fuera de CABA", monto: d.recargo_provincia });
  if (d.recargo_escalera > 0) filas.push({ label: "Recargo por escalera", monto: d.recargo_escalera });
  if (d.monto_paradas_extra > 0) {
    filas.push({ label: `Paradas extra (${d.paradas_extra})`, sub: "Después de la segunda", monto: d.monto_paradas_extra });
  }
  if (d.iva > 0) filas.push({ label: "IVA 21 %", sub: "Factura A", monto: d.iva });
  if (d.peajes > 0 || d.fuente_peajes !== "NINGUNA") {
    filas.push({
      label: "Peajes",
      sub: `${FUENTE_PEAJES_LABEL[d.fuente_peajes]}${d.peajes_detalle?.incompleto ? " · algún peaje sin tarifa" : ""} · sin IVA`,
      monto: d.peajes,
    });
  }
  if (d.ajuste_redondeo !== 0) filas.push({ label: "Redondeo", sub: "A $1.000", monto: d.ajuste_redondeo });
  const fuenteKm = d.entradas?.fuente_km;

  return (
    <div className="billing-rows">
      {filas.map((f) => (
        <div className="billing-row" key={f.label}>
          <div>
            <div className="billing-row__label">{f.label}</div>
            {f.sub && <div className="billing-row__sub">{f.sub}</div>}
          </div>
          <span className="billing-row__amount">{formatARS(f.monto)}</span>
        </div>
      ))}
      {conTotal && (
        <div className="billing-row">
          <div>
            <div className="billing-row__label"><strong>Total</strong></div>
            <div className="billing-row__sub">Rango {formatARS(d.bajo)} – {formatARS(d.alto)}</div>
          </div>
          <span className="billing-row__amount"><strong>{formatARS(d.total)}</strong></span>
        </div>
      )}
      {fuenteKm && FUENTE_KM_LABEL[fuenteKm] && <p className="note">Medido con {FUENTE_KM_LABEL[fuenteKm]}.</p>}
    </div>
  );
}

"use client";

import Select from "@/components/Select";
import {
  AYUDANTES_MAX,
  CARGA_LABEL,
  SERVICIO_HINT,
  SERVICIO_LABEL,
} from "@/lib/precio-v2";
import type { DatosDeclarados, TipoCarga, TipoServicio } from "@/lib/types-pyme";

/**
 * Lo que declara la PyME para el Precio v2 (contrato → "Datos que declara la PyME"). El precio lo
 * calcula el backend: acá sólo se piden los datos. Los números van como texto para poder dejarlos
 * vacíos ("no declarado").
 */
export interface DatosServicioForm {
  tipo_servicio: TipoServicio;
  ayudantes: number;
  factura_a: boolean;
  /** Vacío = no declarados: los calcula el backend con Google. */
  peajes: string;
  tipo_carga: TipoCarga | "";
  bultos: string;
  peso_kg: string;
  volumen_m3: string;
  pallets: string;
  valor_declarado: string;
}

export function datosServicioIniciales(
  d?: DatosDeclarados | null,
  facturaAPorDefecto?: boolean | null
): DatosServicioForm {
  const servicio = d?.tipo_servicio ?? "LIVIANO";
  const txt = (n: number | null | undefined) => (n == null ? "" : String(n));
  return {
    tipo_servicio: servicio,
    ayudantes: servicio === "EQUIPO" ? 2 : Math.min(d?.ayudantes ?? 0, AYUDANTES_MAX[servicio]),
    factura_a: d?.factura_a ?? facturaAPorDefecto ?? false,
    peajes: txt(d?.peajes_estimados),
    tipo_carga: d?.tipo_carga ?? "",
    bultos: txt(d?.bultos),
    peso_kg: txt(d?.peso_kg),
    volumen_m3: txt(d?.volumen_m3),
    pallets: txt(d?.pallets),
    valor_declarado: txt(d?.valor_declarado),
  };
}

const RANGOS: { campo: keyof DatosServicioForm; nombre: string; min: number; max: number; entero: boolean; minExclusivo?: boolean }[] = [
  // El contrato no fija un máximo para los peajes: sólo entero ≥ 0.
  { campo: "peajes", nombre: "Los peajes", min: 0, max: Number.MAX_SAFE_INTEGER, entero: true },
  { campo: "bultos", nombre: "Los bultos", min: 1, max: 10_000, entero: true },
  { campo: "peso_kg", nombre: "El peso", min: 0, max: 45_000, entero: false, minExclusivo: true },
  { campo: "volumen_m3", nombre: "El volumen", min: 0, max: 120, entero: false, minExclusivo: true },
  { campo: "pallets", nombre: "Los pallets", min: 0, max: 60, entero: true },
  { campo: "valor_declarado", nombre: "El valor declarado", min: 0, max: 2_000_000_000, entero: true },
];

const aNumero = (s: string) => Number(s.trim().replace(",", "."));

/** Mismas reglas que el backend, para no hacer el ida y vuelta. El backend sigue siendo la autoridad. */
export function validarDatosServicio(d: DatosServicioForm): string | null {
  for (const r of RANGOS) {
    const s = String(d[r.campo]).trim();
    if (!s) continue;
    const n = aNumero(s);
    if (!Number.isFinite(n)) return `${r.nombre}: tiene que ser un número.`;
    if (r.entero && !Number.isInteger(n)) return `${r.nombre}: tiene que ser un número entero.`;
    if (r.minExclusivo ? n <= r.min : n < r.min) return `${r.nombre}: tiene que ser mayor${r.minExclusivo ? "" : " o igual"} a ${r.min}.`;
    if (n > r.max) return `${r.nombre}: como máximo ${r.max.toLocaleString("es-AR")}.`;
  }
  return null;
}

/**
 * Body con lo declarado. Al **crear** lo vacío no se manda (el backend guarda `null`); al **editar**
 * se manda `null`, que borra lo declarado.
 */
export function datosServicioAEnvio(d: DatosServicioForm, modo: "crear" | "editar"): DatosDeclarados {
  const vacio = modo === "editar" ? null : undefined;
  const num = (s: string) => (s.trim() ? aNumero(s) : vacio);
  const out: DatosDeclarados = {
    tipo_servicio: d.tipo_servicio,
    ayudantes: d.tipo_servicio === "EQUIPO" ? 2 : d.ayudantes,
    factura_a: d.factura_a,
    peajes_estimados: num(d.peajes),
    tipo_carga: d.tipo_carga || vacio,
    bultos: num(d.bultos),
    peso_kg: num(d.peso_kg),
    volumen_m3: num(d.volumen_m3),
    pallets: num(d.pallets),
    valor_declarado: num(d.valor_declarado),
  };
  for (const k of Object.keys(out) as (keyof DatosDeclarados)[]) if (out[k] === undefined) delete out[k];
  return out;
}

const SERVICIOS: TipoServicio[] = ["LIVIANO", "EQUIPO", "CAMION"];
const CARGAS: TipoCarga[] = ["GENERAL", "REFRIGERADA", "PELIGROSA", "FRAGIL"];

export default function DatosServicio({
  valor,
  onChange,
  idPrefix = "ds",
  labelStyle,
}: {
  valor: DatosServicioForm;
  onChange: (v: DatosServicioForm) => void;
  idPrefix?: string;
  labelStyle: React.CSSProperties;
}) {
  const set = <K extends keyof DatosServicioForm>(k: K, v: DatosServicioForm[K]) => onChange({ ...valor, [k]: v });
  const maxAyudantes = AYUDANTES_MAX[valor.tipo_servicio];
  const cargaDeclarada = [valor.tipo_carga, valor.bultos, valor.peso_kg, valor.volumen_m3, valor.pallets, valor.valor_declarado].some(
    (x) => String(x).trim() !== ""
  );

  const numero = (campo: keyof DatosServicioForm, label: string, placeholder: string, decimal = false) => (
    <div>
      <label htmlFor={`${idPrefix}-${campo}`} style={labelStyle}>{label}</label>
      <input
        id={`${idPrefix}-${campo}`}
        className="input"
        inputMode={decimal ? "decimal" : "numeric"}
        placeholder={placeholder}
        value={String(valor[campo])}
        onChange={(e) => set(campo, e.target.value as never)}
      />
    </div>
  );

  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="form-row">
        <div>
          <label htmlFor={`${idPrefix}-servicio`} style={labelStyle}>Tipo de servicio</label>
          <Select
            id={`${idPrefix}-servicio`}
            value={valor.tipo_servicio}
            onChange={(s) =>
              onChange({ ...valor, tipo_servicio: s, ayudantes: s === "EQUIPO" ? 2 : Math.min(valor.ayudantes, AYUDANTES_MAX[s]) })
            }
            opciones={SERVICIOS.map((s) => ({ value: s, label: SERVICIO_LABEL[s] }))}
          />
          <p className="hint">{SERVICIO_HINT[valor.tipo_servicio]}</p>
        </div>
        <div>
          <label htmlFor={`${idPrefix}-ayudantes`} style={labelStyle}>Ayudantes</label>
          <Select
            id={`${idPrefix}-ayudantes`}
            value={valor.ayudantes}
            disabled={valor.tipo_servicio === "EQUIPO"}
            onChange={(n) => set("ayudantes", n)}
            opciones={Array.from({ length: maxAyudantes + 1 }, (_, n) => ({
              value: n,
              label: n === 0 ? "Sin ayudante" : n === 1 ? "1 ayudante" : `${n} ayudantes`,
            }))}
          />
        </div>
      </div>

      <div className="form-row">
        <div>
          <label htmlFor={`${idPrefix}-factura`} style={labelStyle}>Factura</label>
          <Select
            id={`${idPrefix}-factura`}
            value={valor.factura_a ? 1 : 0}
            onChange={(n) => set("factura_a", n === 1)}
            opciones={[
              { value: 0, label: "Sin factura A" },
              { value: 1, label: "Con factura A", detalle: "+ IVA 21 %" },
            ]}
          />
        </div>
        <div>
          {numero("peajes", "Peajes (ida y vuelta, $)", "Los calculamos nosotros")}
          <p className="hint">Si lo dejás vacío, los peajes se calculan automáticamente con la ruta.</p>
        </div>
      </div>

      <details className="form-details" open={cargaDeclarada || undefined}>
        <summary>Detalle de la carga <span className="muted">(opcional)</span></summary>
        <div className="stack" style={{ gap: 12, marginTop: 12 }}>
          <div className="form-row">
            <div>
              <label htmlFor={`${idPrefix}-tipo-carga`} style={labelStyle}>Tipo de carga</label>
              <Select
                id={`${idPrefix}-tipo-carga`}
                value={valor.tipo_carga}
                placeholder="Sin especificar"
                onChange={(t) => set("tipo_carga", t)}
                opciones={CARGAS.map((c) => ({ value: c, label: CARGA_LABEL[c] }))}
              />
            </div>
            {numero("bultos", "Bultos", "Ej.: 12")}
          </div>
          <div className="form-row">
            {numero("peso_kg", "Peso (kg)", "Ej.: 350", true)}
            {numero("volumen_m3", "Volumen (m³)", "Ej.: 4,5", true)}
          </div>
          <div className="form-row">
            {numero("pallets", "Pallets", "Ej.: 2")}
            {numero("valor_declarado", "Valor declarado ($)", "Ej.: 1500000")}
          </div>
          <p className="hint">Le sirve al chofer para saber qué lleva. No cambia el precio.</p>
        </div>
      </details>
    </div>
  );
}

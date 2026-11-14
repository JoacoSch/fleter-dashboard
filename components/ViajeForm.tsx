"use client";

import { useState } from "react";
import ParadasEditor, {
  hayEscalera,
  paradasAEnvio,
  paradasCompletas,
  paradasVacias,
  validarParadas,
  type ParadaForm,
} from "@/components/ParadasEditor";
import DatosServicio, {
  datosServicioAEnvio,
  datosServicioIniciales,
  validarDatosServicio,
  type DatosServicioForm,
} from "@/components/DatosServicio";
import CotizacionPrecio from "@/components/CotizacionPrecio";
import { errorEscalera } from "@/lib/precio-v2";
import MapaParadas from "@/components/MapaParadas";
import Select from "@/components/Select";
import Aviso from "@/components/Aviso";
import { FechaPicker, hoyISO } from "@/components/SelectorFecha";
import type { Chofer, DatosDeclarados, Lugar, ParadaNueva } from "@/lib/types-pyme";

export interface ViajeFormValores {
  id_conductor?: number;
  /** Hora local, formato `YYYY-MM-DDTHH:MM`. */
  fecha: string;
  paradas: ParadaForm[];
  motivo: string;
  descripcion: string;
  /** Lo declarado para el Precio v2. */
  datos?: DatosDeclarados | null;
}

export interface ViajeFormEnvio extends DatosDeclarados {
  id_conductor?: number;
  fecha_programada: string;
  paradas: ParadaNueva[];
  motivo: string;
  descripcion: string;
}

/**
 * Anticipación mínima para programar un viaje, en minutos.
 *
 * La autoridad es el backend (`ANTICIPACION_MINIMA_MINUTOS`, default 60): valida
 * el mínimo y responde `400` si no se cumple. Acá se replica sólo para evitar el
 * ida y vuelta. En staging el backend la baja (incluso a 0) para poder crear un
 * viaje y debuggearlo al toque, así que esto tiene que poder acompañarlo.
 */
const ANTICIPACION_MINIMA_MINUTOS = Number(process.env.NEXT_PUBLIC_ANTICIPACION_MINIMA_MINUTOS ?? 0);

const pad = (n: number) => String(n).padStart(2, "0");

/** Fecha y hora **locales** en `YYYY-MM-DDTHH:MM`: no usar `toISOString()` (UTC). */
export function aFechaLocal(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const labelStyle = {
  display: "block",
  fontSize: 11.5,
  fontWeight: 700,
  letterSpacing: "0.06em",
  textTransform: "uppercase" as const,
  color: "var(--ink-3)",
  marginBottom: 8,
};

/**
 * Formulario de un viaje de PyME, compartido por "Pedir viaje" y "Editar viaje".
 * El precio y la zona los calcula el backend (Precio v2): la web pide lo declarado y muestra la
 * cotización de `estimar-precio`, sin calcular nada.
 *
 * A la derecha, un mapa que dibuja el recorrido a medida que se cargan las paradas.
 *
 * `motivo` y `descripcion` son obligatorios (el backend responde 400 si vienen vacíos).
 */
export default function ViajeForm({
  orgId,
  facturaAPorDefecto,
  choferes,
  lugares,
  inicial,
  modo,
  submitLabel,
  enviandoLabel,
  onSubmit,
}: {
  /** Para cotizar con `estimar-precio`. */
  orgId?: number | null;
  /** `factura_a_por_defecto` de la PyME: valor inicial de "Factura" al crear. */
  facturaAPorDefecto?: boolean | null;
  /** Al editar, lo vacío se manda como `null` (borra lo declarado). */
  modo: "crear" | "editar";
  /** Si viene, muestra el selector de chofer (crear). En edición no se pasa: el chofer se cambia con "Reasignar". */
  choferes?: Chofer[];
  /** Lugares guardados de la PyME, para elegirlos como parada. */
  lugares?: Lugar[];
  inicial?: ViajeFormValores;
  submitLabel: string;
  enviandoLabel: string;
  onSubmit: (v: ViajeFormEnvio) => Promise<void>;
}) {
  const [idConductor, setIdConductor] = useState<number | "">(inicial?.id_conductor ?? "");
  const [dia, setDia] = useState(inicial?.fecha.slice(0, 10) ?? "");
  const [hora, setHora] = useState(inicial?.fecha.slice(11, 16) ?? "");
  const [motivo, setMotivo] = useState(inicial?.motivo ?? "");
  const [descripcion, setDescripcion] = useState(inicial?.descripcion ?? "");
  const [paradas, setParadas] = useState<ParadaForm[]>(inicial?.paradas.length ? inicial.paradas : paradasVacias());
  const [datos, setDatos] = useState<DatosServicioForm>(() => datosServicioIniciales(inicial?.datos, facturaAPorDefecto));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (choferes && idConductor === "") return setError("Elegí el chofer que va a hacer el viaje.");
    if (!dia || !hora) return setError("Elegí la fecha y la hora del viaje.");
    const errorParadas = validarParadas(paradas);
    if (errorParadas) return setError(errorParadas);
    const errorServicio = validarDatosServicio(datos) ?? errorEscalera(datos.tipo_servicio, datos.ayudantes, hayEscalera(paradas));
    if (errorServicio) return setError(errorServicio);
    if (!motivo.trim()) return setError("Contá el motivo del viaje.");
    if (!descripcion.trim()) return setError("Completá las indicaciones para el chofer.");

    setLoading(true);
    try {
      await onSubmit({
        ...datosServicioAEnvio(datos, modo),
        id_conductor: idConductor === "" ? undefined : idConductor,
        fecha_programada: new Date(`${dia}T${hora}`).toISOString(),
        paradas: paradasAEnvio(paradas),
        motivo: motivo.trim(),
        descripcion: descripcion.trim(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar el viaje.");
    } finally {
      setLoading(false);
    }
  }

  const coordsCompletas = paradasCompletas(paradas);
  // Lo que se cotiza: sólo si las paradas y los datos ya pasan la validación.
  const cotizable =
    coordsCompletas && !validarParadas(paradas) && !validarDatosServicio(datos) &&
    !errorEscalera(datos.tipo_servicio, datos.ayudantes, hayEscalera(paradas));
  const bodyCotizacion = cotizable
    ? {
        ...datosServicioAEnvio(datos, "crear"),
        paradas: paradasAEnvio(paradas),
        ...(dia && hora ? { fecha_programada: new Date(`${dia}T${hora}`).toISOString() } : {}),
      }
    : null;

  return (
    <div className="form-con-mapa">
      <form onSubmit={handleSubmit} className="form-con-mapa__form">
        <div className="card" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {choferes && (
            <div>
              <label htmlFor="chofer" style={labelStyle}>Chofer</label>
              <Select
                id="chofer"
                value={idConductor}
                onChange={setIdConductor}
                placeholder="Elegí un chofer…"
                required
                opciones={choferes.map((c) => ({ value: c.id_conductor, label: `${c.nombre} ${c.apellido}` }))}
              />
              <p className="hint">
                El chofer confirma el viaje y elige con qué vehículo lo hace.
              </p>
            </div>
          )}

          <div>
            <label htmlFor="fecha" style={labelStyle}>Fecha y hora</label>
            <FechaPicker
              id="fecha"
              value={dia}
              hora={hora}
              conHora
              required
              min={hoyISO()}
              anticipacionMinutos={ANTICIPACION_MINIMA_MINUTOS}
              onChange={(f, h) => {
                setDia(f);
                setHora(h);
              }}
            />
          </div>

          <div>
            <label style={labelStyle}>Recorrido</label>
            <ParadasEditor paradas={paradas} onChange={setParadas} lugares={lugares} />
          </div>

          <div>
            <label htmlFor="motivo" style={labelStyle}>Motivo del viaje</label>
            <input
              id="motivo"
              className="input"
              maxLength={120}
              placeholder="Ej.: reposición de stock en sucursal Norte"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              required
            />
          </div>

          <div>
            <label htmlFor="descripcion" style={labelStyle}>Indicaciones para el chofer</label>
            <textarea
              id="descripcion"
              className="input"
              rows={3}
              maxLength={500}
              placeholder="Qué lleva, a quién preguntar, horario de recepción…"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              required
            />
          </div>

          <div>
            <p className="form-seccion">Servicio y carga</p>
            <DatosServicio valor={datos} onChange={setDatos} idPrefix="viaje" labelStyle={labelStyle} />
          </div>

          <CotizacionPrecio orgId={orgId} body={bodyCotizacion} />

          {error && <Aviso onCerrar={() => setError(null)}>{error}</Aviso>}

          <div style={{ borderTop: "1px solid var(--line)", paddingTop: 16 }}>
            <button
              type="submit"
              className="btn btn--primary"
              disabled={loading || !coordsCompletas}
              style={{ width: "100%", justifyContent: "center", opacity: loading || !coordsCompletas ? 0.5 : 1 }}
            >
              {loading ? enviandoLabel : submitLabel}
            </button>
          </div>
        </div>
      </form>

      <MapaParadas paradas={paradas} />
    </div>
  );
}

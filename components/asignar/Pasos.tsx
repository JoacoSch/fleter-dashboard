"use client";

import { useState } from "react";
import Link from "next/link";
import { Armchair, Box, ChevronLeft, ChevronRight, Package, Plus, Refrigerator, ShoppingBag, X } from "lucide-react";
import Capsula from "@/components/ui/Capsula";
import Info from "@/components/ui/Info";
import type { ParadaForm } from "@/components/ParadasEditor";
import { etiquetaTipoVehiculo } from "@/lib/vehiculos";
import { SERVICIO_HINT } from "@/lib/precio-v2";
import {
  CUIDADOS,
  DESCRIPCION_MAX,
  diasDelMes,
  MOTIVO_MAX,
  PESO_MAX_KG,
  PESOS,
  QUE_ES,
  type PesoId,
  type QueEs,
} from "@/lib/asignar";
import { MAX_PARADAS, type Chofer, type Lugar, type TipoCarga, type TipoServicio } from "@/lib/types-pyme";
import { nuevaParada, paradaDeLugar } from "./estado";

const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

export function iniciales(nombre: string, apellido: string): string {
  return `${nombre[0] ?? ""}${apellido[0] ?? ""}`.toUpperCase();
}

// ── Chofer ─────────────────────────────────────────────────────────────

export function PasoChofer({
  choferes,
  elegido,
  fijo,
  onElegir,
}: {
  choferes: Chofer[] | null;
  elegido: number | null;
  /** Editar: el chofer no se cambia desde acá (para eso está "Reasignar"). */
  fijo?: boolean;
  onElegir: (id: number) => void;
}) {
  if (choferes === null) {
    return (
      <div className="as-grilla2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="as-chofer is-cargando">
            <span className="fl-esq" style={{ width: "70%", height: 14 }} />
          </div>
        ))}
      </div>
    );
  }
  if (choferes.length === 0) {
    return (
      <p className="fl-sub">
        Todavía no tenés choferes. <Link href="/choferes">Invitá al primero</Link> con un código.
      </p>
    );
  }
  return (
    <>
      {fijo && <p className="as-nota">Para cambiar de chofer usá «Reasignar» en el detalle del viaje.</p>}
      <div className="as-grilla2" role="radiogroup" aria-label="Chofer">
        {choferes.map((c) => {
          const sinVehiculo = c.vehiculos.length === 0;
          const gris = sinVehiculo || (fijo && c.id_conductor !== elegido);
          const v = c.vehiculos[0];
          const on = elegido === c.id_conductor;
          return (
            <button
              key={c.id_conductor}
              type="button"
              role="radio"
              aria-checked={on}
              aria-disabled={gris}
              className={`as-chofer${on ? " is-on" : ""}${gris ? " is-gris" : ""}`}
              onClick={() => !gris && !fijo && onElegir(c.id_conductor)}
            >
              <span className="as-chofer__av">{iniciales(c.nombre, c.apellido)}</span>
              <span className="as-chofer__txt">
                <span className="as-chofer__nombre">
                  {c.nombre} {c.apellido}
                </span>
                <span className="as-chofer__sub">
                  {v ? `${v.marca} ${v.modelo} · ${v.patente}` : "Sin vehículos"}
                </span>
                <span className="as-chofer__estado">
                  <span className={`as-punto${sinVehiculo ? " is-gris" : ""}`} />
                  {sinVehiculo
                    ? "No disponible · no cargó un vehículo"
                    : c.vehiculos.length > 1
                      ? `${c.vehiculos.length} vehículos`
                      : etiquetaTipoVehiculo(v.tipo_vehiculo)}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}

// ── Día y hora ─────────────────────────────────────────────────────────

export function Calendario({
  fecha,
  hoy,
  onElegir,
  habilitado,
}: {
  fecha: string | null;
  hoy: string;
  onElegir: (f: string) => void;
  habilitado: (f: string) => boolean;
}) {
  const [hy, hm] = hoy.split("-").map(Number);
  const [base, setBase] = useState(() => {
    const [y, m] = (fecha ?? hoy).split("-").map(Number);
    return { y, m };
  });
  const dias = diasDelMes(base.y, base.m);
  const enHoy = base.y === hy && base.m === hm;
  const mover = (d: number) =>
    setBase((b) => {
      const m = b.m + d;
      return m < 1 ? { y: b.y - 1, m: 12 } : m > 12 ? { y: b.y + 1, m: 1 } : { y: b.y, m };
    });
  return (
    <div className="as-cal">
      <div className="as-cal__cabeza">
        <button type="button" className="as-cal__flecha" onClick={() => mover(-1)} disabled={enHoy} aria-label="Mes anterior">
          <ChevronLeft size={14} />
        </button>
        <span className="as-cal__mes">
          {MESES[base.m - 1]} {base.y}
        </span>
        <button type="button" className="as-cal__flecha" onClick={() => mover(1)} aria-label="Mes siguiente">
          <ChevronRight size={14} />
        </button>
      </div>
      <div className="as-cal__grilla">
        {["LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM"].map((d) => (
          <span key={d} className="as-cal__dow">
            {d}
          </span>
        ))}
        {dias.map((f, i) => {
          if (!f) return <span key={`v${i}`} />;
          const d = Number(f.slice(8));
          const ok = habilitado(f);
          const finde = i % 7 >= 5;
          return (
            <button
              key={f}
              type="button"
              className={`as-cal__dia${f === fecha ? " is-on" : ""}${f === hoy ? " is-hoy" : ""}${finde ? " is-finde" : ""}`}
              disabled={!ok}
              aria-pressed={f === fecha}
              onClick={() => onElegir(f)}
            >
              {d}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const CUARTOS = [
  { m: 0, sub: "en punto" },
  { m: 15, sub: "y cuarto" },
  { m: 30, sub: "y media" },
  { m: 45, sub: "y 45" },
];

/** "Sale a las…": Mañana / Tarde y noche, 12 horas y los cuatro cuartos de la hora elegida. */
export function HoraPicker({
  hora,
  minuto,
  valido,
  onHora,
  onMinuto,
  titulo = "Sale a las…",
}: {
  hora: number | null;
  minuto: number | null;
  /** El horario se puede elegir (no pasó, anticipación mínima). */
  valido: (h: number, m: number) => boolean;
  onHora: (h: number) => void;
  onMinuto: (m: number) => void;
  titulo?: string;
}) {
  const [franja, setFranja] = useState<"m" | "t">(hora !== null && hora < 12 ? "m" : "t");
  const horas = Array.from({ length: 12 }, (_, i) => (franja === "m" ? i : i + 12));
  const horaOk = (h: number) => CUARTOS.some((c) => valido(h, c.m));
  return (
    <div className="as-hora">
      <div className="as-hora__fila">
        <span className="as-hora__titulo">{titulo}</span>
        <Capsula
          etiqueta="Franja"
          rol="radiogroup"
          activo={franja}
          onElegir={setFranja}
          items={[
            { id: "m", label: <>Mañana <small>0 a 11 h</small></> },
            { id: "t", label: <>Tarde y noche <small>12 a 23 h</small></> },
          ]}
          className="as-hora__franja"
        />
      </div>
      <div className="as-hora__horas fl-desliza" key={franja}>
        {horas.map((h) => (
          <button
            key={h}
            type="button"
            className={`as-hora__h${hora === h ? " is-on" : ""}`}
            disabled={!horaOk(h)}
            aria-pressed={hora === h}
            onClick={() => onHora(h)}
          >
            {h}
          </button>
        ))}
      </div>
      {hora !== null && (
        <div className="as-hora__cuartos fl-imprime">
          {CUARTOS.map((c) => (
            <button
              key={c.m}
              type="button"
              className={`as-hora__c${minuto === c.m ? " is-on" : ""}`}
              disabled={!valido(hora, c.m)}
              aria-pressed={minuto === c.m}
              onClick={() => onMinuto(c.m)}
            >
              <strong>
                {String(hora).padStart(2, "0")}:{String(c.m).padStart(2, "0")}
              </strong>
              <small>{c.sub}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Recorrido ──────────────────────────────────────────────────────────

const pisoTexto = (n: number) => (n === 0 ? "Planta baja" : n === 1 ? "1.er piso" : n === 2 ? "2.º piso" : n === 3 ? "3.er piso" : `${n}.º piso`);

export function PasoRecorrido({
  paradas,
  lugares,
  abierta,
  setAbierta,
  onCambiar,
  bloqueado,
}: {
  paradas: ParadaForm[];
  lugares: Lugar[] | null;
  abierta: number | null;
  setAbierta: (i: number | null) => void;
  /** `completo` = se acaba de llenar la última parada vacía. */
  onCambiar: (p: ParadaForm[], completo: boolean) => void;
  bloqueado?: boolean;
}) {
  const usados = new Set(paradas.map((p) => p.id_lugar).filter((x) => x != null));

  function elegir(i: number, l: Lugar) {
    const ps = paradas.map((p, k) => (k === i ? paradaDeLugar(l, i === 0 ? "CARGA" : "DESCARGA", p.id) : p));
    const prox = ps.findIndex((p) => p.id_lugar == null && p.lat == null);
    setAbierta(prox >= 0 ? prox : null);
    onCambiar(ps, prox < 0);
  }
  function cambiar(i: number, cambio: Partial<ParadaForm>) {
    onCambiar(
      paradas.map((p, k) => (k === i ? { ...p, ...cambio } : p)),
      false
    );
  }
  function agregar() {
    const ps = [...paradas];
    ps.splice(ps.length - 1, 0, nuevaParada());
    onCambiar(ps, false);
    setAbierta(ps.length - 2);
  }
  function quitar(i: number) {
    onCambiar(
      paradas.filter((_, k) => k !== i),
      false
    );
    setAbierta(null);
  }

  return (
    <div className="as-rec">
      {paradas.map((p, i) => {
        const esOrigen = i === 0;
        const esDestino = i === paradas.length - 1;
        const etiqueta = esOrigen ? "Origen" : esDestino ? "Destino" : `Parada ${i}`;
        const vacia = p.id_lugar == null && p.lat == null;
        const pisos = Number(p.pisos || 0);
        const abiertaAca = abierta === i;
        return (
          <div key={p.id} className="as-rec__fila">
            <span className={`as-rec__marca${esOrigen ? " is-origen" : esDestino ? " is-destino" : ""}`} aria-hidden="true">
              {!esOrigen && !esDestino ? i : ""}
            </span>
            <div className="as-rec__cuerpo">
              <div className="as-rec__campo-fila">
                <button
                  type="button"
                  className={`as-rec__campo${abiertaAca ? " is-abierto" : ""}`}
                  aria-expanded={abiertaAca}
                  disabled={bloqueado}
                  onClick={() => setAbierta(abiertaAca ? null : i)}
                >
                  <span className="as-rec__etq">{etiqueta}</span>
                  {vacia ? (
                    <>
                      <span className="as-rec__nombre is-vacio">{esOrigen ? "¿De dónde sale?" : esDestino ? "¿A dónde va?" : "¿Dónde para?"}</span>
                      <span className="as-rec__dir">Elegí uno de tus lugares</span>
                    </>
                  ) : (
                    <>
                      <span className="as-rec__nombre">{p.nombreLugar ?? p.direccion}</span>
                      {p.nombreLugar && <span className="as-rec__dir">{p.direccion}</span>}
                    </>
                  )}
                  <span className="as-rec__flecha" aria-hidden="true">
                    {abiertaAca ? "▲" : "▼"}
                  </span>
                </button>
                {!esOrigen && !esDestino && (
                  <button type="button" className="as-rec__quitar" aria-label={`Quitar la parada ${i}`} onClick={() => quitar(i)} disabled={bloqueado}>
                    <X size={14} />
                  </button>
                )}
              </div>

              {!vacia && !abiertaAca && (
                <div className="as-rec__chips fl-imprime">
                  <button
                    type="button"
                    className="as-chip"
                    title="Tocá para cambiar"
                    disabled={bloqueado}
                    onClick={() => cambiar(i, { operacion: p.operacion === "CARGA" ? "DESCARGA" : "CARGA" })}
                  >
                    {p.operacion === "DESCARGA" ? "Descarga" : p.operacion === "CARGA_Y_DESCARGA" ? "Carga y descarga" : "Carga"}
                  </button>
                  <span className="as-pisos">
                    <span className="as-pisos__txt">{pisoTexto(pisos)}</span>
                    <button
                      type="button"
                      aria-label="Un piso menos"
                      disabled={bloqueado || pisos === 0}
                      onClick={() => cambiar(i, pisos <= 1 ? { pisos: "", acceso: "PLANTA_BAJA" } : { pisos: String(pisos - 1) })}
                    >
                      −
                    </button>
                    <button
                      type="button"
                      aria-label="Un piso más"
                      disabled={bloqueado || pisos >= 60}
                      onClick={() =>
                        cambiar(i, { pisos: String(pisos + 1), acceso: p.acceso === "ASCENSOR" ? "ASCENSOR" : "ESCALERA" })
                      }
                    >
                      +
                    </button>
                  </span>
                  {pisos > 0 && (
                    <>
                      <button type="button" className={`as-chip${p.acceso === "ESCALERA" ? " is-on" : ""}`} aria-pressed={p.acceso === "ESCALERA"} disabled={bloqueado} onClick={() => cambiar(i, { acceso: "ESCALERA" })}>
                        Por escalera
                      </button>
                      <button type="button" className={`as-chip${p.acceso === "ASCENSOR" ? " is-on" : ""}`} aria-pressed={p.acceso === "ASCENSOR"} disabled={bloqueado} onClick={() => cambiar(i, { acceso: "ASCENSOR" })}>
                        Por ascensor
                      </button>
                    </>
                  )}
                  <Info>
                    Los pisos suman tiempo y precio: más por escalera que por ascensor. Con escalera hace falta al menos un ayudante.
                  </Info>
                </div>
              )}

              {abiertaAca && (
                <div className="as-rec__lista fl-imprime">
                  {lugares === null ? (
                    <span className="fl-esq" style={{ height: 44 }} />
                  ) : lugares.length === 0 ? (
                    <p className="fl-sub as-rec__vacia">Todavía no guardaste lugares.</p>
                  ) : (
                    <div className="as-rec__grilla">
                      {lugares.map((l) => {
                        const usado = usados.has(l.id_lugar) && p.id_lugar !== l.id_lugar;
                        return (
                          <button
                            key={l.id_lugar}
                            type="button"
                            className={`as-lugar${usado ? " is-usado" : ""}${p.id_lugar === l.id_lugar ? " is-on" : ""}`}
                            disabled={usado}
                            onClick={() => elegir(i, l)}
                          >
                            <span className="as-lugar__nombre">{l.nombre}</span>
                            <span className="as-lugar__dir">{l.direccion}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <Link href="/lugares" className="as-rec__nuevo">
                    + Guardar un lugar nuevo
                  </Link>
                </div>
              )}
            </div>
          </div>
        );
      })}
      {paradas.length < MAX_PARADAS && (
        <button type="button" className="as-rec__agregar" onClick={agregar} disabled={bloqueado}>
          + Agregar parada en el medio
        </button>
      )}
    </div>
  );
}

// ── Servicio ───────────────────────────────────────────────────────────

const VEHICULOS: { id: TipoServicio; label: string }[] = [
  { id: "LIVIANO", label: "Liviano" },
  { id: "EQUIPO", label: "Equipo" },
  { id: "CAMION", label: "Camión" },
];

export function PasoServicio({
  servicio,
  ayudantes,
  escalera,
  onServicio,
  onAyudantes,
}: {
  servicio: TipoServicio | null;
  ayudantes: number | null;
  escalera: boolean;
  onServicio: (s: TipoServicio) => void;
  onAyudantes: (n: number) => void;
}) {
  const AY = [
    { n: 0, label: "Sin ayudante", sub: "Carga el chofer" },
    { n: 1, label: "1 ayudante", sub: "Para bultos pesados" },
    { n: 2, label: "2 ayudantes", sub: "Mudanza o mucha carga" },
  ];
  return (
    <div className="as-serv">
      <span className="fl-etiqueta">Vehículo</span>
      <div className="as-celdas3">
        {VEHICULOS.map((v) => (
          <button key={v.id} type="button" className={`as-celda${servicio === v.id ? " is-on" : ""}`} aria-pressed={servicio === v.id} onClick={() => onServicio(v.id)}>
            <span className="as-celda__info">
              <Info>{SERVICIO_HINT[v.id]}</Info>
            </span>
            <strong>{v.label}</strong>
            <small>{v.id === "EQUIPO" ? "Con 2 ayudantes" : v.id === "LIVIANO" ? "Utilitario o furgón" : "Camión"}</small>
          </button>
        ))}
      </div>
      <span className="fl-etiqueta">Ayudantes</span>
      <div className="as-celdas3">
        {AY.map((a) => {
          const porEquipo = servicio === "EQUIPO" && a.n !== 2;
          const sinEquipo = servicio !== null && servicio !== "EQUIPO" && a.n === 2;
          const porEscalera = escalera && a.n === 0 && servicio !== "EQUIPO";
          const off = servicio === null || porEquipo || sinEquipo || porEscalera;
          const motivo = porEquipo
            ? "El servicio Equipo va siempre con 2 ayudantes."
            : sinEquipo
              ? "Para 2 ayudantes elegí el servicio Equipo."
              : porEscalera
                ? "Hay una parada por escalera: hace falta al menos un ayudante."
                : servicio === null
                  ? "Primero elegí el vehículo."
                  : a.sub;
          const on = ayudantes === a.n && servicio !== null;
          return (
            <button key={a.n} type="button" className={`as-celda as-celda--baja${on ? " is-on" : ""}`} aria-pressed={on} disabled={off} onClick={() => onAyudantes(a.n)}>
              <span className="as-celda__info">
                <Info>{motivo}</Info>
              </span>
              <strong>{a.label}</strong>
              <small>{a.sub}</small>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── Carga ──────────────────────────────────────────────────────────────

const ICONO: Record<QueEs, React.ReactNode> = {
  Cajas: <Box size={20} />,
  Pallets: <Package size={20} />,
  Bolsas: <ShoppingBag size={20} />,
  Muebles: <Armchair size={20} />,
  Electro: <Refrigerator size={20} />,
  Otro: <Plus size={20} />,
};

export function PasoCarga({
  queEs,
  bultos,
  peso,
  pesoOtro,
  cuidados,
  onCambiar,
  onCuidados,
  onSaltear,
}: {
  queEs: QueEs[];
  bultos: number;
  peso: PesoId | "";
  pesoOtro: string;
  cuidados: TipoCarga | "";
  onCambiar: (c: { queEs?: QueEs[]; bultos?: number; peso?: PesoId | ""; pesoOtro?: string }) => void;
  onCuidados: (c: TipoCarga) => void;
  onSaltear: () => void;
}) {
  const otroMal = peso === "mas" && pesoOtro.trim() !== "" && !(Number(pesoOtro) > 1000 && Number(pesoOtro) <= PESO_MAX_KG);
  return (
    <div className="as-carga">
      <p className="as-nota">Opcional: cada dato ayuda al chofer a llegar preparado.</p>
      <span className="fl-etiqueta as-etq">
        Qué es <Info>Podés elegir más de una. Va al principio de las indicaciones para el chofer.</Info>
      </span>
      <div className="as-queEs">
        {QUE_ES.map((q) => {
          const on = queEs.includes(q);
          return (
            <button
              key={q}
              type="button"
              className={`as-celda as-celda--icono${on ? " is-on" : ""}`}
              aria-pressed={on}
              onClick={() => onCambiar({ queEs: on ? queEs.filter((x) => x !== q) : [...queEs, q] })}
            >
              {ICONO[q]}
              <strong>{q}</strong>
            </button>
          );
        })}
      </div>
      <div className="as-carga__fila">
        <span className="fl-etiqueta as-etq">
          Cuántos bultos <Info>Cajas, bolsas o piezas sueltas, contadas una por una.</Info>
        </span>
        <span className="as-contador">
          <button type="button" aria-label="Un bulto menos" disabled={bultos === 0} onClick={() => onCambiar({ bultos: bultos - 1 })}>
            −
          </button>
          <strong aria-live="polite">{bultos}</strong>
          <button type="button" aria-label="Un bulto más" disabled={bultos >= 10_000} onClick={() => onCambiar({ bultos: bultos + 1 })}>
            +
          </button>
        </span>
      </div>
      <span className="fl-etiqueta as-etq">
        Peso total <Info>Aproximado. Con «Más de 1.000» escribí los kilos.</Info>
      </span>
      <div className="as-opciones4">
        {PESOS.map((p) => (
          <button key={p.id} type="button" className={`as-op${peso === p.id ? " is-on" : ""}`} aria-pressed={peso === p.id} onClick={() => onCambiar({ peso: peso === p.id ? "" : p.id })}>
            {p.label}
          </button>
        ))}
      </div>
      {peso === "mas" && (
        <label className="as-kilos fl-imprime">
          <input
            className="fl-campo__control"
            type="number"
            inputMode="numeric"
            min={1001}
            max={PESO_MAX_KG}
            placeholder="Kilos, por ejemplo 2500"
            value={pesoOtro}
            onChange={(e) => onCambiar({ pesoOtro: e.target.value })}
            aria-invalid={otroMal}
          />
          <span>kg</span>
          {otroMal && <span className="fl-error">Entre 1.001 y {PESO_MAX_KG.toLocaleString("es-AR")} kg.</span>}
        </label>
      )}
      <span className="fl-etiqueta as-etq">
        Cuidados <Info>Si va refrigerado, frágil o es peligrosa, el chofer lo sabe antes de confirmar.</Info>
      </span>
      <div className="as-opciones4">
        {CUIDADOS.map((c) => (
          <button key={c.id} type="button" className={`as-op${cuidados === c.id ? " is-on" : ""}`} aria-pressed={cuidados === c.id} onClick={() => onCuidados(c.id)}>
            {c.label}
          </button>
        ))}
      </div>
      <button type="button" className="fl-btn fl-btn--texto as-saltear" onClick={onSaltear}>
        No hace falta, saltear
      </button>
    </div>
  );
}

// ── Notas ──────────────────────────────────────────────────────────────

export function PasoNotas({
  motivo,
  indicaciones,
  largoDescripcion,
  onCambiar,
}: {
  motivo: string;
  indicaciones: string;
  /** Largo de la descripción completa (con la línea de "Qué es"). */
  largoDescripcion: number;
  onCambiar: (c: { motivo?: string; indicaciones?: string }) => void;
}) {
  return (
    <div className="as-notas">
      <label className="fl-campo">
        <span className="fl-etiqueta">Para qué es</span>
        <input
          className="fl-campo__control"
          type="text"
          maxLength={MOTIVO_MAX}
          placeholder="Motivo del viaje (ej.: reposición de stock)"
          value={motivo}
          onChange={(e) => onCambiar({ motivo: e.target.value })}
          required
        />
      </label>
      <label className="fl-campo">
        <span className="fl-etiqueta">Indicaciones para el chofer</span>
        <textarea
          className="fl-campo__control"
          rows={3}
          placeholder="Indicaciones para el chofer: a quién preguntar, horario de recepción…"
          value={indicaciones}
          onChange={(e) => onCambiar({ indicaciones: e.target.value })}
          required
        />
        <span className={`fl-campo__ayuda${largoDescripcion > DESCRIPCION_MAX ? " fl-error" : ""}`}>
          {largoDescripcion} / {DESCRIPCION_MAX}
        </span>
      </label>
      <p className="as-nota">Las dos cosas son obligatorias: el chofer las ve antes de confirmar.</p>
    </div>
  );
}

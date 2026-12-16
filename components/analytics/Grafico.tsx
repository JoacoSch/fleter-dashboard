"use client";

import { useState } from "react";
import type { Agrupar, IntervaloEvolucion } from "@/lib/types-pyme";
import { acumular, ejes, etiquetaIntervalo, plata, plataCorta, type Rango } from "@/lib/analytics-pyme";

export type Vista = "gasto" | "pesas" | "espejo" | "avance";

export const VISTAS: { id: Vista; label: string }[] = [
  { id: "gasto", label: "Gasto por día" },
  { id: "pesas", label: "Pedidos y terminados" },
  { id: "espejo", label: "Lo hecho y lo que faltó" },
  { id: "avance", label: "Avance del período" },
];

const W = 1180;
const T = 30;
const B = 300;
const L = 104;
const R = W - 16;

interface Props {
  vista: Vista;
  evolucion: IntervaloEvolucion[];
  /** Los intervalos del período anterior, alineados por posición (para la punteada del gasto). */
  anterior: IntervaloEvolucion[] | null;
  agrupar: Agrupar;
  rango: Rango;
  ejeX: string;
  hoy: string;
}

/** Nombre de la unidad del eje: "día", "mes" o "semana". */
export function porUnidad(agrupar: Agrupar): string {
  return agrupar === "mes" ? "mes" : agrupar === "semana" ? "semana" : "día";
}

/**
 * Gráfico del período, en SVG propio (sin librerías). Cuatro vistas sobre `evolucion`:
 * gasto (con el período anterior punteado), pedidos y terminados, lo hecho y lo que faltó, y el
 * avance acumulado. Los intervalos que todavía no llegaron no dibujan "terminados".
 */
export default function Grafico({ vista, evolucion, anterior, agrupar, rango, ejeX, hoy }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const n = evolucion.length;
  if (n === 0) return null;

  const slot = (R - L) / n;
  const muchas = slot < 26;
  const xc = (i: number) => L + slot * (i + 0.5);
  const yv = (v: number, tope: number) => B - ((B - T) * v) / tope;
  const fut = (iv: IntervaloEvolucion) => iv.desde > hoy;
  const esHoy = (iv: IntervaloEvolucion) => iv.desde <= hoy && hoy <= iv.hasta;
  const etiquetas = evolucion.map((iv) => etiquetaIntervalo(iv, agrupar, rango));
  const op = (i: number) => (hover !== null && hover !== i ? 0.35 : 1);
  const unidad = porUnidad(agrupar);

  const grid = (ej: { paso: number; tope: number }, fmt: (v: number) => string) =>
    [0, 1, 2, 3, 4].map((k) => ({ y: yv(ej.paso * k, ej.tope), label: fmt(ej.paso * k) }));

  let cuerpo: React.ReactNode = null;
  let lineas: { y: number; label: string }[] = [];
  let ejeY = "Viajes";
  let tip: React.ReactNode = null;

  if (vista === "gasto") {
    ejeY = "Pesos";
    const cur = evolucion.map((iv) => (fut(iv) ? null : iv.gasto));
    const prev = anterior ? evolucion.map((_, i) => anterior[i]?.gasto ?? null) : [];
    const vals = [...cur, ...prev].filter((v): v is number => v !== null);
    const ej = ejes(Math.max(1, ...vals));
    lineas = grid(ej, plataCorta);
    const pts = cur.map((v, i) => (v === null ? null : { x: xc(i), y: yv(v, ej.tope), i })).filter((p) => p !== null);
    const pp = prev.map((v, i) => (v === null ? null : { x: xc(i), y: yv(v, ej.tope) })).filter((p) => p !== null);
    const path = (a: { x: number; y: number }[]) => (a.length ? "M" + a.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" L") : "");
    const linea = path(pts);
    const area = pts.length ? `${linea} L${pts[pts.length - 1].x.toFixed(1)} ${B} L${pts[0].x.toFixed(1)} ${B} Z` : "";
    cuerpo = (
      <>
        {pp.length > 0 && <path d={path(pp)} fill="none" stroke="var(--fl-apagado)" strokeWidth="1.6" strokeDasharray="6 5" />}
        {area && <path d={area} fill="var(--fl-naranja-halo)" opacity=".75" />}
        {linea && <path d={linea} fill="none" stroke="var(--fl-naranja)" strokeWidth="2.6" strokeLinejoin="round" />}
        {pts.map((p) => (
          <circle key={p.i} cx={p.x} cy={p.y} r={muchas ? 3 : 4.5} fill="var(--fl-superficie)" stroke="var(--fl-naranja)" strokeWidth="2" opacity={op(p.i)} />
        ))}
      </>
    );
    if (hover !== null) {
      const iv = evolucion[hover];
      tip = (
        <>
          <strong>{etiquetas[hover].larga}</strong>
          <span>{fut(iv) ? "Todavía no llegó" : `Gastaste ${plata(iv.gasto)}`}</span>
          {anterior?.[hover] && <span className="an-tip__sub">Período anterior: {plata(anterior[hover].gasto)}</span>}
        </>
      );
    }
  } else if (vista === "pesas" || vista === "espejo") {
    const r = muchas ? 5 : 7;
    if (vista === "pesas") {
      const ej = ejes(Math.max(1, ...evolucion.map((iv) => iv.solicitados)), true);
      lineas = grid(ej, (v) => String(Math.round(v)));
      cuerpo = evolucion.map((iv, i) => {
        if (!iv.solicitados) return null;
        const f = fut(iv);
        const ys = yv(iv.solicitados, ej.tope);
        const yf = yv(f ? 0 : iv.finalizados, ej.tope);
        return (
          <g key={i} opacity={op(i)}>
            <line x1={xc(i)} x2={xc(i)} y1={ys} y2={yf} stroke="var(--fl-naranja)" strokeWidth="2" strokeDasharray={f ? "4 4" : undefined} />
            <circle cx={xc(i)} cy={ys} r={r} fill="var(--fl-superficie)" stroke="var(--fl-naranja)" strokeWidth="2" />
            {!f && <circle cx={xc(i)} cy={yv(iv.finalizados, ej.tope)} r={r} fill="var(--fl-naranja)" />}
          </g>
        );
      });
    } else {
      const falta = (iv: IntervaloEvolucion) => Math.max(0, iv.solicitados - iv.finalizados);
      const mx = Math.max(1, ...evolucion.map((iv) => Math.max(iv.finalizados, falta(iv))));
      const ej = ejes(mx, true);
      const MID = (T + B) / 2;
      const ye = (v: number) => (((B - T) / 2) * v) / ej.tope;
      lineas = [-4, -2, 0, 2, 4].map((q) => ({ y: MID - ye(ej.paso * q), label: String(Math.abs(ej.paso * q)) }));
      const bw = Math.min(46, slot * 0.62);
      cuerpo = (
        <>
          {evolucion.map((iv, i) => (
            <g key={i} opacity={op(i)}>
              <rect x={xc(i) - bw / 2} y={MID - ye(iv.finalizados)} width={bw} height={ye(iv.finalizados)} rx="3" fill="var(--fl-naranja)" />
              <rect
                x={xc(i) - bw / 2}
                y={MID}
                width={bw}
                height={ye(falta(iv))}
                rx="3"
                fill="var(--fl-naranja-halo)"
                stroke="var(--fl-naranja)"
                strokeWidth="1.5"
                strokeDasharray={fut(iv) ? "4 3" : undefined}
              />
            </g>
          ))}
          <line x1={L} x2={R} y1={MID} y2={MID} stroke="var(--fl-tinta)" strokeWidth="1.5" />
        </>
      );
    }
    if (hover !== null) {
      const iv = evolucion[hover];
      tip = (
        <>
          <strong>{etiquetas[hover].larga}</strong>
          <span>
            {iv.solicitados} {iv.solicitados === 1 ? "pedido" : "pedidos"} · {iv.finalizados} {iv.finalizados === 1 ? "terminado" : "terminados"}
          </span>
          {iv.solicitados > iv.finalizados && <span className="an-tip__sub">Faltan {iv.solicitados - iv.finalizados}</span>}
        </>
      );
    }
  } else {
    ejeY = "Viajes acumulados";
    const acu = acumular(evolucion);
    const total = acu[acu.length - 1]?.s ?? 0;
    const ej = ejes(Math.max(1, total), true);
    lineas = grid(ej, (v) => String(Math.round(v)));
    const pts = acu.map((p, i) => ({ ...p, x: xc(i), fut: fut(evolucion[i]) }));
    const pas = pts.filter((p) => !p.fut);
    const ult = pas[pas.length - 1];
    const path = (a: typeof pts, k: "s" | "f") => (a.length ? "M" + a.map((p) => `${p.x.toFixed(1)} ${yv(p[k], ej.tope).toFixed(1)}`).join(" L") : "");
    const area = (a: typeof pts, k: "s" | "f") => (a.length ? `${path(a, k)} L${a[a.length - 1].x.toFixed(1)} ${B} L${a[0].x.toFixed(1)} ${B} Z` : "");
    cuerpo = (
      <>
        <path d={area(pts, "s")} fill="var(--fl-naranja-suave)" />
        <path d={area(pas, "f")} fill="var(--fl-naranja)" opacity=".9" />
        <path d={path(pts, "s")} fill="none" stroke="var(--fl-naranja-texto)" strokeWidth="2" strokeDasharray="6 5" />
        {ult && ult.s > ult.f && (
          <line x1={ult.x} x2={ult.x} y1={yv(ult.s, ej.tope)} y2={yv(ult.f, ej.tope)} stroke="var(--fl-tinta)" strokeWidth="3" />
        )}
      </>
    );
    if (hover !== null) {
      const p = acu[hover];
      tip = (
        <>
          <strong>Hasta {etiquetas[hover].larga}</strong>
          <span>
            {p.s} pedidos · {p.f} terminados
          </span>
        </>
      );
    }
  }

  const hx = hover !== null ? xc(hover) : 0;

  return (
    <div className="an-graf" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} 380`} className="an-graf__svg" role="img" aria-label={`${VISTAS.find((v) => v.id === vista)?.label}, por ${unidad}`}>
        <text x="18" y={(T + B) / 2} transform={`rotate(-90 18 ${(T + B) / 2})`} textAnchor="middle" className="an-graf__eje">
          {ejeY}
        </text>
        {lineas.map((g, i) => (
          <g key={i}>
            <line x1={L} x2={R} y1={g.y} y2={g.y} stroke="var(--fl-linea)" strokeWidth="1" />
            <text x={L - 12} y={g.y + 4} textAnchor="end" className="an-graf__num">
              {g.label}
            </text>
          </g>
        ))}
        <line x1={L} x2={R} y1={B} y2={B} stroke="var(--fl-tinta-2)" strokeWidth="1.5" />
        {hover !== null && <rect x={hx - slot / 2} y={T} width={slot} height={B - T} fill="var(--fl-gris-suave)" opacity=".6" />}
        {cuerpo}
        {evolucion.map((iv, i) => {
          const d = etiquetas[i].corta;
          const cada = !muchas || i === 0 || (i + 1) % 5 === 0 || esHoy(iv);
          return (
            <text key={i} x={xc(i)} y={B + 22} textAnchor="middle" className={`an-graf__x${esHoy(iv) ? " is-hoy" : ""}`}>
              {cada ? d : ""}
            </text>
          );
        })}
        <text x={(L + R) / 2} y={B + 52} textAnchor="middle" className="an-graf__eje">
          {ejeX}
        </text>
        {evolucion.map((_, i) => (
          <rect key={i} x={xc(i) - slot / 2} y={T} width={slot} height={B - T + 30} fill="transparent" onMouseEnter={() => setHover(i)} onClick={() => setHover(i)} />
        ))}
      </svg>
      {tip && (
        <div className="an-tip" style={{ left: `${(hx / W) * 100}%` }} role="status">
          {tip}
        </div>
      )}
    </div>
  );
}

/** Las dos o cuatro líneas de "Cómo leerlo" de cada vista. */
export function notasDe(vista: Vista, agrupar: Agrupar, hayAnterior: boolean): { marca: string; texto: string }[] {
  const por = porUnidad(agrupar);
  switch (vista) {
    case "gasto":
      return [
        { marca: "li", texto: `Lo que pagaste por los viajes terminados cada ${por}.` },
        { marca: "pr", texto: hayAnterior ? "La punteada gris es el período anterior, para comparar." : "No hay período anterior para comparar." },
      ];
    case "pesas":
      return [
        { marca: "pe", texto: `Círculo vacío: viajes que pediste para ese ${por}.` },
        { marca: "at", texto: "Círculo lleno: viajes terminados." },
        { marca: "no", texto: "La línea entre los dos es lo que faltó terminar: más larga, más faltó." },
      ];
    case "espejo":
      return [
        { marca: "at", texto: "Hacia arriba, terminados." },
        { marca: "pe", texto: "Hacia abajo, lo que no se terminó: pendientes, cancelados o vencidos." },
      ];
    default:
      return [
        { marca: "pr", texto: `La punteada suma, ${por} por ${por}, todos los viajes que pediste.` },
        { marca: "at", texto: "La zona naranja suma los terminados." },
        { marca: "ta", texto: "La raya negra en el último día con datos mide lo que falta terminar." },
      ];
  }
}

export function introDe(vista: Vista, agrupar: Agrupar): string {
  const por = porUnidad(agrupar);
  switch (vista) {
    case "gasto":
      return `Pasá el mouse por un ${por} para ver los dos valores.`;
    case "pesas":
      return `Cada ${por} tiene dos puntos: lo que pediste y lo que se terminó.`;
    case "espejo":
      return `Arriba de la línea, lo que se hizo; abajo, lo que no. Un ${por} perfecto tiene todo arriba.`;
    default:
      return "Muestra cómo se fue completando lo que pediste. Si la zona naranja alcanza la punteada, está todo hecho.";
  }
}

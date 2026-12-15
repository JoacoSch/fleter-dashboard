import { describe, expect, it } from "vitest";
import {
  acumular,
  comparar,
  duracion,
  ejes,
  pendientes,
  periodo,
  plata,
  plataCorta,
  puntualidadPct,
  textoAnterior,
} from "@/lib/analytics-pyme";

const HOY = "2026-12-14"; // lunes

describe("periodo", () => {
  it("mes: del 1 al último día, por día", () => {
    expect(periodo("mes", 0, HOY)).toMatchObject({ desde: "2026-12-01", hasta: "2026-12-31", agrupar: "dia", label: "Diciembre de 2026", enCurso: true });
    expect(periodo("mes", -1, HOY)).toMatchObject({ desde: "2026-11-01", hasta: "2026-11-30", enCurso: false });
    expect(periodo("mes", 2, HOY)).toMatchObject({ desde: "2027-02-01", hasta: "2027-02-28", label: "Febrero de 2027" });
  });
  it("semana: de lunes a domingo", () => {
    expect(periodo("semana", 0, HOY)).toMatchObject({ desde: "2026-12-14", hasta: "2026-12-20", label: "Semana del 14 dic al 20 dic" });
    expect(periodo("semana", 0, "2026-12-13")).toMatchObject({ desde: "2026-12-07", hasta: "2026-12-13" });
    expect(periodo("semana", -1, HOY)).toMatchObject({ desde: "2026-12-07", hasta: "2026-12-13" });
  });
  it("hoy, año y todo", () => {
    expect(periodo("hoy", 0, HOY)).toMatchObject({ desde: HOY, hasta: HOY, label: "Hoy, lun 14 de diciembre" });
    expect(periodo("hoy", -1, HOY).label).toBe("dom 13 de diciembre");
    expect(periodo("anio", 0, HOY)).toMatchObject({ desde: "2026-01-01", hasta: "2026-12-31", agrupar: "mes", label: "Año 2026" });
    expect(periodo("todo", 0, HOY)).toMatchObject({ desde: null, hasta: HOY, agrupar: "mes" });
  });
});

describe("comparar", () => {
  const vs = textoAnterior("2026-10-31", "2026-11-30");
  it("porcentaje con flecha y valor anterior", () => {
    expect(comparar(85, 100, String, vs)).toBe("↓ 15 % vs. el 31 oct al 30 nov (100)");
    expect(comparar(100, 100, String, vs)).toBe("Igual que el 31 oct al 30 nov (100)");
  });
  it("puntos para los porcentajes", () => {
    expect(comparar(12, 11, (v) => `${v} %`, vs, "pp")).toBe("↑ 1 punto vs. el 31 oct al 30 nov (11 %)");
    expect(comparar(76, 85, (v) => `${v} %`, vs, "pp")).toBe("↓ 9 puntos vs. el 31 oct al 30 nov (85 %)");
  });
  it("sin anterior", () => {
    expect(comparar(5, null, String, vs)).toBe("Sin período anterior para comparar");
    expect(comparar(5, 3, String, null)).toBe("Sin período anterior para comparar");
    expect(comparar(5, 0, String, vs)).toBe("vs. el 31 oct al 30 nov: 0");
  });
});

describe("métricas", () => {
  it("puntualidad sobre los que tienen llegada", () => {
    expect(puntualidadPct({ iniciados: 31, A_TIEMPO: 25, TARDE: 4, MUY_TARDE: 1, SIN_DATO: 1 })).toBe(83);
    expect(puntualidadPct({ iniciados: 0, A_TIEMPO: 0, TARDE: 0, MUY_TARDE: 0, SIN_DATO: 0 })).toBeNull();
  });
  it("pendientes = asignados + confirmados", () => {
    expect(pendientes({ por_estado: { ASIGNADO: 2, CONFIRMADO: 1, EN_RUTA: 4 } })).toBe(3);
  });
  it("formatos", () => {
    expect(plata(4218500)).toBe("$4.218.500");
    expect(plataCorta(1_000_000)).toBe("$1,0 M");
    expect(plataCorta(750_000)).toBe("$750 mil");
    expect(duracion(121)).toBe("2 h 01 min");
    expect(duracion(null)).toBe("—");
  });
  it("ejes redondos y acumulados", () => {
    expect(ejes(930_000)).toEqual({ paso: 250_000, tope: 1_000_000 });
    expect(ejes(3, true)).toEqual({ paso: 1, tope: 4 });
    expect(acumular([{ solicitados: 2, finalizados: 1 }, { solicitados: 3, finalizados: 3 }])).toEqual([{ s: 2, f: 1 }, { s: 5, f: 4 }]);
  });
});

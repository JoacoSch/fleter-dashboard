import { describe, expect, it } from "vitest";
import {
  armarDescripcion,
  diasDelMes,
  diferencias,
  fechaHoraAR,
  horarioValido,
  kgDesdePeso,
  leerDescripcion,
  partesAR,
  pesoDesdeKg,
  textoHoras,
  textoSale,
} from "@/lib/asignar";

describe("Qué es ↔ descripción", () => {
  it("va como primera línea y se lee de vuelta", () => {
    const d = armarDescripcion(["Cajas", "Pallets"], "Tocar timbre 2B");
    expect(d).toBe("Carga: Cajas, Pallets.\nTocar timbre 2B");
    expect(leerDescripcion(d)).toEqual({ queEs: ["Cajas", "Pallets"], indicaciones: "Tocar timbre 2B" });
  });
  it("sin Qué es, sólo las indicaciones", () => {
    expect(armarDescripcion([], "  Hola ")).toBe("Hola");
    expect(leerDescripcion("Hola")).toEqual({ queEs: [], indicaciones: "Hola" });
  });
  it("una primera línea ajena no se toca", () => {
    expect(leerDescripcion("Carga: frágil, cuidado.\nx")).toEqual({ queEs: [], indicaciones: "Carga: frágil, cuidado.\nx" });
    expect(leerDescripcion(null)).toEqual({ queEs: [], indicaciones: "" });
  });
});

describe("peso", () => {
  it("manda el tope del rango", () => {
    expect(kgDesdePeso("100", "")).toBe(100);
    expect(kgDesdePeso("1000", "")).toBe(1000);
    expect(kgDesdePeso("mas", "2500")).toBe(2500);
    expect(kgDesdePeso("mas", "900")).toBeNull();
    expect(kgDesdePeso("", "")).toBeNull();
  });
  it("lee el rango de un peso guardado", () => {
    expect(pesoDesdeKg(100)).toEqual({ peso: "100", otro: "" });
    expect(pesoDesdeKg(320)).toEqual({ peso: "500", otro: "" });
    expect(pesoDesdeKg(3000)).toEqual({ peso: "mas", otro: "3000" });
    expect(pesoDesdeKg(null)).toEqual({ peso: "", otro: "" });
  });
});

describe("fechas de Argentina", () => {
  it("ida y vuelta con UTC−3", () => {
    expect(fechaHoraAR("2026-12-16", 15, 30)).toBe("2026-12-16T18:30:00.000Z");
    expect(fechaHoraAR("2026-12-16", 22, 0)).toBe("2026-12-17T01:00:00.000Z");
    expect(partesAR("2026-12-17T01:00:00.000Z")).toEqual({ fecha: "2026-12-16", hora: 22, minuto: 0 });
  });
  it("anticipación mínima", () => {
    const ahora = new Date("2026-12-16T18:00:00.000Z"); // 15:00 en AR
    expect(horarioValido("2026-12-16", 15, 0, ahora, 0)).toBe(true);
    expect(horarioValido("2026-12-16", 14, 45, ahora, 0)).toBe(false);
    expect(horarioValido("2026-12-16", 15, 45, ahora, 60)).toBe(false);
    expect(horarioValido("2026-12-16", 16, 0, ahora, 60)).toBe(true);
  });
  it("calendario con lunes primero", () => {
    const dic = diasDelMes(2026, 12); // 1/12/2026 es martes
    expect(dic[0]).toBeNull();
    expect(dic[1]).toBe("2026-12-01");
    expect(dic.length).toBe(32);
  });
  it("textos", () => {
    expect(textoSale("2026-12-16", 15, 30)).toBe("mié 16/12 · 15:30 h");
    expect(textoHoras(1)).toBe("1 h");
    expect(textoHoras(1.5)).toBe("1 h 30 min");
    expect(textoHoras(0.75)).toBe("45 min");
  });
});

describe("diferencias", () => {
  it("devuelve sólo lo que cambió", () => {
    const antes = { motivo: "a", bultos: 2, paradas: [{ id_lugar: 1 }] };
    expect(diferencias(antes, { motivo: "a", bultos: 3, paradas: [{ id_lugar: 1 }] })).toEqual({ bultos: 3 });
    expect(diferencias(antes, { ...antes, paradas: [{ id_lugar: 2 }] })).toEqual({ paradas: [{ id_lugar: 2 }] });
  });
});

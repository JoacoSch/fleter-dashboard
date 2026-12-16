import { describe, it, expect } from "vitest";
import { describirRecurrencia, diaSemanaISO, fechasDeSerie, fmtFechaCorta, hoyAR, sumarDias } from "@/lib/series";
import { formatDiferencia, formatHoras, tonoDiferencia } from "@/lib/viajes";
import { paradasAEnvio, validarParadas } from "@/components/ParadasEditor";

describe("describirRecurrencia", () => {
  it("diaria", () => {
    expect(describirRecurrencia({ frecuencia: "DIARIA", hora: "09:00" })).toBe("Todos los días a las 09:00");
  });
  it("días de la semana, ordenados (1 = lunes)", () => {
    expect(describirRecurrencia({ frecuencia: "DIAS_SEMANA", hora: "07:30", dias_semana: [5, 1, 3] })).toBe(
      "Lunes, miércoles y viernes a las 07:30"
    );
  });
  it("semanal y mensual", () => {
    expect(describirRecurrencia({ frecuencia: "SEMANAL", hora: "10:00", dia_semana: 6 })).toBe("Todos los sábados a las 10:00");
    expect(describirRecurrencia({ frecuencia: "MENSUAL", hora: "10:00", dia_mes: 31 })).toBe("El día 31 de cada mes a las 10:00");
  });
});

describe("fechas de la serie (hora de Argentina)", () => {
  it("hoy es la fecha argentina, no la UTC", () => {
    // 02:00Z del 11/10 = 23:00 del 10/10 en Argentina
    expect(hoyAR(new Date("2026-10-11T02:00:00Z"))).toBe("2026-10-10");
  });
  it("suma días cruzando el mes", () => {
    expect(sumarDias("2026-10-11", 30)).toBe("2026-11-10");
  });
  it("formatea sin correrse de día", () => {
    expect(fmtFechaCorta("2026-11-01")).toBe("1/11");
  });
});

describe("tiempos del Paso 3", () => {
  it("horas float a texto", () => {
    expect(formatHoras(1.2447222)).toBe("1h 15min");
    expect(formatHoras(0.5)).toBe("30min");
    expect(formatHoras(null)).toBe("—");
  });
  it("diferencia: positivo = tarde", () => {
    expect(formatDiferencia(7)).toBe("+7 min");
    expect(formatDiferencia(-41)).toBe("−41 min");
    expect(formatDiferencia(0)).toBe("A horario");
    expect(formatDiferencia(null)).toBe("—");
  });
});

describe("paradas del formulario (Paso 4)", () => {
  const coords = (id: number) => ({ id, direccion: "Av. Siempreviva 742", lat: -34.6, lng: -58.4 });
  it("un lugar guardado se manda sólo con id_lugar", () => {
    expect(
      paradasAEnvio([{ ...coords(1), id_lugar: 40, nombreLugar: "Depósito" }, coords(2)])
    ).toEqual([{ id_lugar: 40 }, { lat: -34.6, lng: -58.4, direccion: "Av. Siempreviva 742" }]);
  });
  it("más de 10 paradas no pasa", () => {
    expect(validarParadas(Array.from({ length: 11 }, (_, i) => coords(i)))).toMatch(/máximo 10/);
    expect(validarParadas(Array.from({ length: 10 }, (_, i) => coords(i)))).toBeNull();
  });
  it("una dirección sin coordenadas no pasa, un lugar sí", () => {
    expect(validarParadas([{ id: 1, direccion: "Algo", lat: null, lng: null }, coords(2)])).toMatch(/sugerencias/);
    expect(validarParadas([{ id: 1, direccion: "", lat: null, lng: null, id_lugar: 40 }, coords(2)])).toBeNull();
  });
});

describe("tonoDiferencia", () => {
  it("tarde en rojo, temprano en amarillo, a horario sin color", () => {
    expect(tonoDiferencia(10).tono).toBe("tarde");
    expect(tonoDiferencia(-10).tono).toBe("temprano");
    expect(tonoDiferencia(0)).toEqual({ tono: null, intensidad: 0 });
    expect(tonoDiferencia(null)).toEqual({ tono: null, intensidad: 0 });
  });
  it("la intensidad crece con el desvío y topea en 30 min", () => {
    expect(tonoDiferencia(15).intensidad).toBeCloseTo(0.5);
    expect(tonoDiferencia(-90).intensidad).toBe(1);
  });
});


describe("fechasDeSerie", () => {
  it("días de la semana, con lunes = 1", () => {
    expect(diaSemanaISO("2026-12-14")).toBe(1);
    expect(diaSemanaISO("2026-12-20")).toBe(7);
    expect(fechasDeSerie({ tipo: "semana", dias: [1, 3] }, "2026-12-14", "2026-12-20")).toEqual(["2026-12-14", "2026-12-16"]);
  });
  it("ventana inclusiva de 31 días", () => {
    const todos = fechasDeSerie({ tipo: "semana", dias: [1, 2, 3, 4, 5, 6, 7] }, "2026-12-15", sumarDias("2026-12-15", 30));
    expect(todos.length).toBe(31);
  });
  it("días del mes, con fin de mes", () => {
    expect(fechasDeSerie({ tipo: "mes", dias: [1, 15] }, "2026-12-15", "2027-01-14")).toEqual(["2026-12-15", "2027-01-01"]);
    expect(fechasDeSerie({ tipo: "mes", dias: [31] }, "2026-11-01", "2026-11-30")).toEqual(["2026-11-30"]);
    expect(fechasDeSerie({ tipo: "mes", dias: [30, 31] }, "2026-11-01", "2026-11-30")).toEqual(["2026-11-30", "2026-11-30"]);
  });
});

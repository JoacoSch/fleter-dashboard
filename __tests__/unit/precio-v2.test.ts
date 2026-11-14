import { describe, expect, it } from "vitest";
import {
  datosServicioAEnvio,
  datosServicioIniciales,
  validarDatosServicio,
} from "@/components/DatosServicio";
import { hayEscalera, paradasAEnvio, validarParadas, type ParadaForm } from "@/components/ParadasEditor";
import { cargaDeclarada, errorEscalera, textoParadaDeclarada, textoServicio } from "@/lib/precio-v2";
import { esDesgloseV2 } from "@/lib/types-pyme";

const parada = (extra: Partial<ParadaForm> = {}): ParadaForm => ({
  id: 1,
  direccion: "Av. Corrientes 1234",
  lat: -34.6,
  lng: -58.38,
  ...extra,
});

describe("datos declarados (Precio v2)", () => {
  it("arranca en LIVIANO sin ayudantes y toma la factura A de la PyME", () => {
    const d = datosServicioIniciales(null, true);
    expect(d.tipo_servicio).toBe("LIVIANO");
    expect(d.ayudantes).toBe(0);
    expect(d.factura_a).toBe(true);
  });

  it("EQUIPO lleva siempre 2 ayudantes", () => {
    const d = { ...datosServicioIniciales(), tipo_servicio: "EQUIPO" as const, ayudantes: 0 };
    expect(datosServicioAEnvio(d, "crear").ayudantes).toBe(2);
  });

  it("al crear no manda lo vacío; al editar lo manda como null (borra lo declarado)", () => {
    const d = datosServicioIniciales();
    const crear = datosServicioAEnvio(d, "crear");
    expect("peso_kg" in crear).toBe(false);
    expect("peajes_estimados" in crear).toBe(false);
    const editar = datosServicioAEnvio(d, "editar");
    expect(editar.peso_kg).toBeNull();
    expect(editar.peajes_estimados).toBeNull();
    expect(editar.tipo_carga).toBeNull();
  });

  it("convierte los números y acepta coma decimal", () => {
    const d = { ...datosServicioIniciales(), peso_kg: "350,5", pallets: "2", peajes: "10374" };
    const b = datosServicioAEnvio(d, "crear");
    expect(b.peso_kg).toBe(350.5);
    expect(b.pallets).toBe(2);
    expect(b.peajes_estimados).toBe(10374);
  });

  it("valida los rangos del contrato", () => {
    const base = datosServicioIniciales();
    expect(validarDatosServicio(base)).toBeNull();
    expect(validarDatosServicio({ ...base, pallets: "61" })).toMatch(/pallets/i);
    expect(validarDatosServicio({ ...base, pallets: "1.5" })).toMatch(/entero/);
    expect(validarDatosServicio({ ...base, peso_kg: "0" })).toMatch(/mayor a 0/);
    expect(validarDatosServicio({ ...base, bultos: "0" })).toMatch(/bultos/i);
    expect(validarDatosServicio({ ...base, volumen_m3: "abc" })).toMatch(/número/);
  });

  it("escalera exige un ayudante o el servicio EQUIPO", () => {
    expect(errorEscalera("LIVIANO", 0, true)).not.toBeNull();
    expect(errorEscalera("LIVIANO", 1, true)).toBeNull();
    expect(errorEscalera("EQUIPO", 2, true)).toBeNull();
    expect(errorEscalera("CAMION", 0, false)).toBeNull();
  });
});

describe("paradas con acceso (Precio v2)", () => {
  it("manda acceso, pisos y operación sólo si se declararon", () => {
    const [a, b] = paradasAEnvio([
      parada(),
      parada({ id: 2, acceso: "ESCALERA", pisos: "3", operacion: "DESCARGA" }),
    ]);
    expect(a).toEqual({ lat: -34.6, lng: -58.38, direccion: "Av. Corrientes 1234" });
    expect(b).toMatchObject({ acceso: "ESCALERA", pisos: 3, operacion: "DESCARGA" });
  });

  it("con un lugar guardado manda { id_lugar } más lo declarado", () => {
    const [p] = paradasAEnvio([parada({ id_lugar: 40, acceso: "PLANTA_BAJA" })]);
    expect(p).toEqual({ id_lugar: 40, acceso: "PLANTA_BAJA" });
  });

  it("pide los pisos con escalera o ascensor", () => {
    expect(validarParadas([parada(), parada({ id: 2, acceso: "ASCENSOR", pisos: "" })])).toMatch(/pisos/);
    expect(validarParadas([parada(), parada({ id: 2, acceso: "ASCENSOR", pisos: "61" })])).toMatch(/pisos/);
    expect(validarParadas([parada(), parada({ id: 2, acceso: "ASCENSOR", pisos: "4" })])).toBeNull();
    expect(hayEscalera([parada({ acceso: "ESCALERA", pisos: "1" })])).toBe(true);
  });
});

describe("textos de lo declarado", () => {
  it("resume el servicio", () => {
    expect(textoServicio({ tipo_servicio: "CAMION", ayudantes: 1, factura_a: true })).toBe("Camión · 1 ayudante · factura A");
    expect(textoServicio({})).toBeNull();
  });

  it("lista sólo la carga que vino", () => {
    expect(cargaDeclarada({ peso_kg: 1200, pallets: 0, bultos: null })).toEqual([
      ["Peso", "1.200 kg"],
      ["Pallets", "0"],
    ]);
  });

  it("describe el acceso de una parada", () => {
    expect(textoParadaDeclarada({ acceso: "ESCALERA", pisos: 2, operacion: "CARGA" })).toBe("Escalera · 2 pisos · Carga");
    expect(textoParadaDeclarada({})).toBe("");
  });

  it("distingue el desglose v2 del v1", () => {
    expect(esDesgloseV2(null)).toBe(false);
    expect(esDesgloseV2({ precio_por_tiempo: 1, precio_por_distancia: null, tiempo_horas: 1, distancia_km: 1, tarifa_hora: 1, tarifa_km: null })).toBe(false);
    expect(esDesgloseV2({ version: 2 } as never)).toBe(true);
  });
});

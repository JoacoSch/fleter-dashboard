import { describe, expect, it } from "vitest";
import { alternarPermiso, textoHistorial } from "@/lib/equipo";
import type { EntradaHistorial } from "@/lib/types-pyme";

describe("alternarPermiso", () => {
  it("prender Gestionar prende Ver", () => {
    expect(alternarPermiso(["ANALYTICS"], "GESTIONAR_VIAJES")).toEqual(["VER_VIAJES", "GESTIONAR_VIAJES", "ANALYTICS"]);
  });
  it("apagar Ver apaga Gestionar", () => {
    expect(alternarPermiso(["VER_VIAJES", "GESTIONAR_VIAJES", "CHOFERES"], "VER_VIAJES")).toEqual(["CHOFERES"]);
  });
  it("apagar Gestionar deja Ver", () => {
    expect(alternarPermiso(["VER_VIAJES", "GESTIONAR_VIAJES"], "GESTIONAR_VIAJES")).toEqual(["VER_VIAJES"]);
  });
});

const base: EntradaHistorial = {
  id_historial: 1,
  accion: "PERMISOS",
  fecha: "2026-12-12T19:40:00Z",
  afectado: { id_usuario: 2, nombre: "Lucía", apellido: "Fernández" },
  actor: { id_usuario: 1, nombre: "Joaquín", apellido: "Test" },
  id_invitacion: null,
  antes: { es_dueno: false, permisos: ["VER_VIAJES"] },
  despues: { es_dueno: false, permisos: ["VER_VIAJES", "CHOFERES"] },
};

describe("textoHistorial", () => {
  it("permiso dado", () => expect(textoHistorial(base)).toBe("Le dio «Choferes» a Lucía"));
  it("permiso sacado", () =>
    expect(textoHistorial({ ...base, antes: base.despues, despues: base.antes })).toBe("Le sacó «Choferes» a Lucía"));
  it("canje sin permisos", () =>
    expect(textoHistorial({ ...base, accion: "CANJE", antes: null, despues: { es_dueno: false, permisos: [] } })).toBe(
      "Sumó a Lucía Fernández sin permisos"
    ));
});

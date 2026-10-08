import { describe, it, expect } from "vitest";
import { codigoCompleto, formatCodigoInvitacion, formatCuit, normalizarCuit } from "@/lib/pyme";
import {
  ESTADOS_TERMINALES,
  esEnCurso,
  esProximo,
  ESTADO_LABEL,
  ESTADO_LABEL_ACTIVO,
} from "@/lib/estados";
import { ESTADOS_VIAJE } from "@/lib/types-admin";

describe("CUIT", () => {
  it("normaliza igual que el backend (30-71234567-1 = 30712345671)", () => {
    expect(normalizarCuit("30-71234567-1")).toBe("30712345671");
  });
  it("formatea sólo si hay 11 dígitos", () => {
    expect(formatCuit("30712345671")).toBe("30-71234567-1");
    expect(formatCuit("123")).toBe("123");
  });
});

describe("código de invitación", () => {
  it("ignora guiones, espacios y minúsculas", () => {
    expect(formatCodigoInvitacion(" gz32f - jnqsr ")).toBe("GZ32F-JNQSR");
  });
  it("no rompe mientras se tipea", () => {
    expect(formatCodigoInvitacion("gz3")).toBe("GZ3");
    expect(codigoCompleto("GZ32F-JNQ")).toBe(false);
    expect(codigoCompleto("GZ32F-JNQSR")).toBe(true);
  });
  it("recorta a 10 caracteres", () => {
    expect(formatCodigoInvitacion("GZ32FJNQSRXXX")).toBe("GZ32F-JNQSR");
  });
});

describe("estados del viaje interno", () => {
  it("todos los estados tienen etiqueta", () => {
    for (const e of ESTADOS_VIAJE) {
      expect(ESTADO_LABEL[e]).toBeTruthy();
      expect(ESTADO_LABEL_ACTIVO[e]).toBeTruthy();
    }
  });
  it("RECHAZADO y VENCIDO son finales (con FINALIZADO y CANCELADO)", () => {
    expect([...ESTADOS_TERMINALES].sort()).toEqual(["CANCELADO", "FINALIZADO", "RECHAZADO", "VENCIDO"]);
  });
  it("ASIGNADO y CONFIRMADO son próximos, no en curso", () => {
    expect(esProximo("ASIGNADO")).toBe(true);
    expect(esProximo("CONFIRMADO")).toBe(true);
    expect(esEnCurso("CONFIRMADO")).toBe(false);
    expect(esEnCurso("CARGANDO")).toBe(true);
  });
});

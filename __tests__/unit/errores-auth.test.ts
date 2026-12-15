import { describe, expect, it } from "vitest";
import { codigoFirebase, mensajeErrorAuth } from "@/lib/errores-auth";

const fb = (code: string) => Object.assign(new Error(`Firebase: Error (${code}).`), { code });

describe("errores-auth", () => {
  it("reconoce el código de Firebase", () => {
    expect(codigoFirebase(fb("auth/email-already-in-use"))).toBe("auth/email-already-in-use");
    expect(codigoFirebase(new Error("x"))).toBeNull();
    expect(codigoFirebase(null)).toBeNull();
  });

  it("traduce el mail ya usado", () => {
    expect(mensajeErrorAuth(fb("auth/email-already-in-use"), "x")).toBe(
      "Ya tenés una cuenta con este mail: iniciá sesión",
    );
  });

  it("no muestra nada si se cerró el popup", () => {
    expect(mensajeErrorAuth(fb("auth/popup-closed-by-user"), "x")).toBe("");
  });

  it("código desconocido cae al texto por defecto con el código, no al inglés de Firebase", () => {
    expect(mensajeErrorAuth(fb("auth/algo-nuevo"), "Error al registrarse")).toBe("Error al registrarse (auth/algo-nuevo)");
  });

  it("los errores del backend pasan con su mensaje", () => {
    expect(mensajeErrorAuth(new Error("El DNI ya esta registrado"), "x")).toBe("El DNI ya esta registrado");
  });
});

import { describe, it, expect } from "vitest";
import { validarContacto, textoContacto, mailtoContacto, CONTACT_EMAIL } from "@/lib/contacto";

const valido = {
  nombre: " Ana Pérez ",
  empresa: "Metalúrgica Sur",
  email: "Ana@Metalurgica.com.ar",
  telefono: "11 2345 6789",
  choferes: "4 a 10",
  mensaje: "Hacemos 30 viajes por mes.",
};

describe("validarContacto", () => {
  it("acepta un pedido completo y normaliza espacios y mail", () => {
    const r = validarContacto(valido);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data.nombre).toBe("Ana Pérez");
      expect(r.data.email).toBe("ana@metalurgica.com.ar");
    }
  });

  it("teléfono, choferes y mensaje son opcionales", () => {
    const r = validarContacto({ nombre: "Ana", empresa: "Sur", email: "a@b.co" });
    expect(r.ok).toBe(true);
  });

  it("marca los obligatorios que faltan", () => {
    const r = validarContacto({});
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errores).sort()).toEqual(["email", "empresa", "nombre"]);
  });

  it("rechaza mail, teléfono y rango inválidos", () => {
    const r = validarContacto({ ...valido, email: "ana@", telefono: "123", choferes: "muchos" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errores).sort()).toEqual(["choferes", "email", "telefono"]);
  });

  it("rechaza textos demasiado largos y entradas que no son objeto", () => {
    expect(validarContacto({ ...valido, mensaje: "x".repeat(2001) }).ok).toBe(false);
    expect(validarContacto("hola").ok).toBe(false);
    expect(validarContacto(null).ok).toBe(false);
  });
});

describe("textoContacto y mailtoContacto", () => {
  it("arma el cuerpo con guiones donde no hay dato", () => {
    const r = validarContacto({ nombre: "Ana", empresa: "Sur", email: "a@b.co" });
    if (!r.ok) throw new Error("debería validar");
    const t = textoContacto(r.data);
    expect(t).toContain("Teléfono: —");
    expect(t).toContain("(sin mensaje)");
  });

  it("el mailto va al mail comercial con asunto y cuerpo codificados", () => {
    const r = validarContacto(valido);
    if (!r.ok) throw new Error("debería validar");
    const href = mailtoContacto(r.data);
    expect(href.startsWith(`mailto:${CONTACT_EMAIL}?subject=`)).toBe(true);
    expect(decodeURIComponent(href)).toContain("Metalúrgica Sur");
  });
});

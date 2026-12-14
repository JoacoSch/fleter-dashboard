"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { User } from "firebase/auth";
import { useAuth } from "@/hooks/useAuth";
import { homeForRole } from "@/lib/roles";
import { mensajeErrorAuth } from "@/lib/errores-auth";
import AuthShell from "@/components/AuthShell";
import Aviso from "@/components/Aviso";

/**
 * "Completá tu registro": la persona tiene sesión de Firebase pero el backend
 * no la tiene (`/auth/login` → 404 USUARIO_NO_REGISTRADO). Pasa cuando entra con
 * Google por primera vez o cuando cerró la página a mitad del registro con mail.
 *
 * Manda `POST /api/auth/registro-cliente` con el token y sin email ni contraseña;
 * con el 201 entra directo a la app.
 */
export default function CompletarRegistroPage() {
  const { user, profile, loading, registroPendiente } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/login");
    else if (profile) router.replace(homeForRole(profile.rol));
  }, [loading, user, profile, router]);

  return (
    <AuthShell ancho>
      <h1 className="auth-title">Completá tu registro</h1>
      <p className="auth-subtitle">
        Te faltan tus datos para terminar de crear la cuenta de tu PyME. Después creás tu PyME o te
        sumás con un código de invitación.
      </p>
      {user && !profile && registroPendiente ? (
        // `key`: los datos de Google se cargan una sola vez por usuario.
        <FormCompletar key={user.uid} user={user} />
      ) : (
        <p className="auth-subtitle">Cargando…</p>
      )}
    </AuthShell>
  );
}

/** Nombre y apellido sugeridos a partir del nombre de la cuenta de Google. */
function separarNombre(displayName: string | null): { nombre: string; apellido: string } {
  const partes = (displayName ?? "").trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return { nombre: "", apellido: "" };
  return { nombre: partes[0], apellido: partes.slice(1).join(" ") };
}

function FormCompletar({ user }: { user: User }) {
  const { completarRegistro, logout } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState(() => ({
    ...separarNombre(user.displayName),
    dni: "",
    telefono: user.phoneNumber ?? "",
  }));
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function set(field: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const rol = await completarRegistro(form);
      router.push(homeForRole(rol));
    } catch (err) {
      // 409 "El DNI ya esta registrado": se corrige y se reintenta con el mismo usuario.
      setError(mensajeErrorAuth(err, "No se pudo completar el registro"));
      setLoading(false);
    }
  }

  async function usarOtraCuenta() {
    await logout();
    router.replace("/login");
  }

  return (
    <form onSubmit={handleSubmit}>
      <section className="form-section">
        <p className="form-section__title">Tus datos</p>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="nombre">Nombre</label>
            <input id="nombre" type="text" placeholder="Juan" value={form.nombre} onChange={set("nombre")} required autoComplete="given-name" />
          </div>
          <div className="field">
            <label htmlFor="apellido">Apellido</label>
            <input id="apellido" type="text" placeholder="García" value={form.apellido} onChange={set("apellido")} required autoComplete="family-name" />
          </div>
          <div className="field">
            <label htmlFor="dni">DNI</label>
            <input id="dni" type="text" inputMode="numeric" placeholder="12345678" value={form.dni} onChange={set("dni")} required minLength={7} maxLength={9} pattern="\d{7,9}" />
          </div>
          <div className="field">
            <label htmlFor="telefono">Teléfono (opcional)</label>
            <input id="telefono" type="tel" placeholder="+54 9 11 1234-5678" value={form.telefono} onChange={set("telefono")} autoComplete="tel" />
          </div>
        </div>
      </section>

      {user.email && (
        <p className="auth-footer">
          Cuenta: <strong>{user.email}</strong>
        </p>
      )}

      {error && <Aviso>{error}</Aviso>}

      <div className="form-actions">
        <p className="auth-footer">
          ¿No es tu cuenta?{" "}
          <button type="button" className="auth-link auth-link--boton" onClick={usarOtraCuenta} disabled={loading}>
            Usar otra
          </button>
        </p>
        <button type="submit" className="btn btn--primary btn--lg" disabled={loading}>
          {loading ? "Creando cuenta..." : "Crear cuenta"}
        </button>
      </div>
    </form>
  );
}

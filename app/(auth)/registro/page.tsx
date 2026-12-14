"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { MARKETPLACE_HABILITADO } from "@/lib/flags";
import { useRouter } from "next/navigation";
import { Building2, Truck, Warehouse, ArrowLeft } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { homeForRole } from "@/lib/roles";
import { codigoFirebase, mensajeErrorAuth } from "@/lib/errores-auth";
import AuthShell from "@/components/AuthShell";
import Aviso from "@/components/Aviso";
import GoogleIcon from "@/components/GoogleIcon";
import PasswordInput from "@/components/PasswordInput";

export default function RegistroPage() {
  const { register, loginWithGoogle } = useAuth();
  const router = useRouter();
  const [perfil, setPerfil] = useState<"pyme" | null>(null);
  const [form, setForm] = useState({
    nombre: "",
    apellido: "",
    dni: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState("");
  /** El mail ya tiene cuenta en Firebase: el aviso lleva al login. */
  const [mailEnUso, setMailEnUso] = useState(false);
  const [loading, setLoading] = useState(false);

  function set(field: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setMailEnUso(false);
    setLoading(true);
    try {
      // Crea la cuenta y deja la sesión iniciada: se entra directo, sin pasar por el login.
      const rol = await register(form);
      router.push(homeForRole(rol));
    } catch (err) {
      // Si el backend rechaza (p. ej. 409 "El DNI ya esta registrado"), la cuenta
      // de Firebase queda creada y con sesión: corregir y reintentar usa ese usuario.
      setMailEnUso(codigoFirebase(err) === "auth/email-already-in-use");
      setError(mensajeErrorAuth(err, "Error al registrarse"));
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setError("");
    setMailEnUso(false);
    setLoading(true);
    try {
      const rol = await loginWithGoogle();
      // `null`: la cuenta de Google todavía no está registrada en Fleter.
      router.push(rol ? homeForRole(rol) : "/completar-registro");
    } catch (err) {
      setError(mensajeErrorAuth(err, "Error con Google"));
      setLoading(false);
    }
  }

  if (!perfil) {
    return (
      <AuthShell ancho>
        <h1 className="auth-title">Creá tu cuenta</h1>
        <p className="auth-subtitle">Elegí cómo vas a usar Fleter. Cada perfil tiene su propio panel.</p>

        <div className="option-cards option-cards--grandes">
          <button type="button" className="option-card" onClick={() => setPerfil("pyme")}>
            <span className="option-card__icon"><Building2 size={22} /></span>
            <span className="option-card__title">Soy una PyME</span>
            <span className="option-card__desc">Registro mis choferes, les asigno viajes y sigo cada envío.</span>
          </button>
          <Link href="/registro/conductor" className="option-card">
            <span className="option-card__icon"><Truck size={22} /></span>
            <span className="option-card__title">Soy conductor</span>
            <span className="option-card__desc">Hago los viajes que me asignan las PyMEs con mi vehículo.</span>
          </Link>
          {MARKETPLACE_HABILITADO && (
            <Link href="/registro/gerente" className="option-card">
              <span className="option-card__icon"><Warehouse size={22} /></span>
              <span className="option-card__title">Tengo una empresa fletera</span>
              <span className="option-card__desc">Administro flota y conductores y distribuyo los viajes.</span>
            </Link>
          )}
        </div>

        <p className="auth-footer mt-32">
          ¿Ya tenés cuenta?{" "}
          <Link href="/login" className="auth-link">Iniciá sesión</Link>
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell ancho>
      <button type="button" className="btn btn--ghost back-link" onClick={() => setPerfil(null)}>
        <ArrowLeft size={14} /> Cambiar perfil
      </button>
      <h1 className="auth-title">Cuenta para tu PyME</h1>
      <p className="auth-subtitle">Después de entrar, creás tu PyME o te sumás con un código de invitación.</p>

      <button type="button" className="btn btn--full" onClick={handleGoogle} disabled={loading}>
        <GoogleIcon />
        Continuar con Google
      </button>

      <div className="divider divider--spaced">o con tu email</div>

      <form onSubmit={handleSubmit}>
        <section className="form-section">
          <p className="form-section__title">Tus datos</p>
          <div className="form-grid form-grid--3">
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
          </div>
        </section>

        <section className="form-section">
          <p className="form-section__title">Acceso</p>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" type="email" placeholder="vos@empresa.com" value={form.email} onChange={set("email")} required autoComplete="email" />
            </div>
            <div className="field">
              <label htmlFor="password">Contraseña</label>
              <PasswordInput id="password" placeholder="Mínimo 8 caracteres" value={form.password} onChange={set("password")} required minLength={8} autoComplete="new-password" />
            </div>
          </div>
        </section>

        {error && (
          <Aviso>
            {mailEnUso ? (
              <>Ya tenés una cuenta con este mail: <Link href="/login" className="auth-link">iniciá sesión</Link></>
            ) : (
              error
            )}
          </Aviso>
        )}

        <div className="form-actions">
          <p className="auth-footer">
            ¿Ya tenés cuenta? <Link href="/login" className="auth-link">Iniciá sesión</Link>
          </p>
          <button type="submit" className="btn btn--primary btn--lg" disabled={loading}>
            {loading ? "Creando cuenta..." : "Crear cuenta"}
          </button>
        </div>
      </form>
    </AuthShell>
  );
}

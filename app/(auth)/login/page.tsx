"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { homeForRole } from "@/lib/roles";
import AuthShell from "@/components/AuthShell";
import Aviso from "@/components/Aviso";
import GoogleIcon from "@/components/GoogleIcon";
import PasswordInput from "@/components/PasswordInput";
import { mensajeErrorAuth } from "@/lib/errores-auth";

export default function LoginPage() {
  const { login, loginWithGoogle, registroPendiente, loading: authLoading } = useAuth();
  const router = useRouter();

  // Sesión de Firebase sin usuario en el backend (cerró a mitad del registro o
  // primera vez con Google): se termina el registro en vez de volver a loguearse.
  useEffect(() => {
    if (!authLoading && registroPendiente) router.replace("/completar-registro");
  }, [authLoading, registroPendiente, router]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const role = await login(email, password);
      router.push(role ? homeForRole(role) : "/completar-registro");
    } catch (err) {
      setError(mensajeErrorAuth(err, "Error al iniciar sesión"));
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setError("");
    setLoading(true);
    try {
      const role = await loginWithGoogle();
      router.push(role ? homeForRole(role) : "/completar-registro");
    } catch (err) {
      setError(mensajeErrorAuth(err, "Error con Google"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <h1 className="auth-title">Iniciá sesión</h1>
      <p className="auth-subtitle">Entrá al panel de tu empresa, tu flota o tus viajes.</p>

      <button type="button" className="btn btn--full" onClick={handleGoogle} disabled={loading}>
        <GoogleIcon />
        Continuar con Google
      </button>

      <div className="divider divider--spaced">o con tu email</div>

      <form onSubmit={handleSubmit} className="auth-form">
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            placeholder="vos@empresa.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </div>

        <div className="field">
          <div className="field__label-row">
            <label htmlFor="password">Contraseña</label>
            <Link href="/recuperar" className="auth-link">¿La olvidaste?</Link>
          </div>
          <PasswordInput
            id="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
        </div>

        {error && <Aviso>{error}</Aviso>}

        <button type="submit" className="btn btn--primary btn--full" disabled={loading}>
          {loading ? "Ingresando..." : "Ingresar"}
        </button>
      </form>

      <p className="auth-footer mt-28">
        ¿No tenés cuenta?{" "}
        <Link href="/registro" className="auth-link">Creá una</Link>
      </p>
    </AuthShell>
  );
}

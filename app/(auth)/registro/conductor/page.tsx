"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import AuthShell from "@/components/AuthShell";
import Stepper, { PASOS_REGISTRO_CONDUCTOR } from "@/components/Stepper";
import { FechaPicker, hoyISO } from "@/components/SelectorFecha";
import Aviso from "@/components/Aviso";
import PasswordInput from "@/components/PasswordInput";
import { LICENCIA_OPCIONAL } from "@/lib/flags";

const HOY = hoyISO();
const ANIO = new Date().getFullYear();

/**
 * Registro del conductor en tres pasos. El vehículo ya no se pide acá: se carga
 * después desde "Mis vehículos" (hace falta uno para confirmar un viaje, no para
 * registrarse). Al terminar va a `/conductor`, que le pide el código de su PyME.
 */
export default function RegistroConductorPage() {
  const { registerConductor } = useAuth();
  const router = useRouter();
  const [paso, setPaso] = useState(0);
  const [form, setForm] = useState({
    nombre: "",
    apellido: "",
    dni: "",
    email: "",
    telefono: "",
    nro_licencia: "",
    licencia_vencimiento: "",
    password: "",
    password2: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function set(field: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    // La validación nativa solo ve los inputs del paso montado: los valores de
    // los otros pasos siguen en el estado.
    if (paso < 2) {
      setPaso(paso + 1);
      return;
    }
    if (form.password !== form.password2) {
      setError("Las contraseñas no coinciden");
      return;
    }
    setLoading(true);
    try {
      await registerConductor({
        nombre: form.nombre,
        apellido: form.apellido,
        dni: form.dni,
        email: form.email,
        password: form.password,
        telefono: form.telefono || undefined,
        // Con LICENCIA_OPCIONAL lo vacío no se manda; si llega uno, el backend lo valida igual.
        ...(form.nro_licencia.trim() ? { nro_licencia: form.nro_licencia.trim() } : {}),
        ...(form.licencia_vencimiento
          ? { licencia_vencimiento: new Date(form.licencia_vencimiento).toISOString() }
          : {}),
      });
      router.push("/conductor");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al registrarse");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      ancho
      titular={<>Manejá tus viajes, <em>sin vueltas</em>.</>}
      bajada="Vinculate a una PyME con su código, confirmá los viajes que te asignan con tu vehículo y cerrá la entrega desde la app."
      bullets={[
        "Elegís con qué vehículo hacés cada viaje",
        "Fecha, hora, recorrido y tarifa antes de confirmar",
        "Trabajá con una o varias PyMEs",
      ]}
    >
      <Link href="/registro" className="btn btn--ghost back-link">
        <ArrowLeft size={14} /> Cambiar perfil
      </Link>
      <h1 className="auth-title">Registrate como conductor</h1>
      <p className="auth-subtitle">Son tres pasos. Tu vehículo lo cargás después, desde Mis vehículos.</p>

      <Stepper pasos={PASOS_REGISTRO_CONDUCTOR} actual={paso} />

      <form onSubmit={handleSubmit}>
        {paso === 0 && (
          <section className="form-section">
            <p className="form-section__title">Datos personales</p>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="nombre">Nombre</label>
                <input id="nombre" type="text" placeholder="Juan" value={form.nombre} onChange={set("nombre")} required autoFocus autoComplete="given-name" />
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
                <label htmlFor="telefono">Teléfono <span className="opt">(recomendado)</span></label>
                <input id="telefono" type="tel" placeholder="+54 9 11 1234-5678" value={form.telefono} onChange={set("telefono")} autoComplete="tel" />
                <span className="field__hint">Es el número que ve el cliente para coordinar la entrega.</span>
              </div>
            </div>
          </section>
        )}

        {paso === 1 && (
          <section className="form-section">
            <p className="form-section__title">
              Licencia de conducir{LICENCIA_OPCIONAL && <span className="opt"> (opcional)</span>}
            </p>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="nro_licencia">Número de licencia</label>
                <input id="nro_licencia" type="text" placeholder="B1234567" value={form.nro_licencia} onChange={set("nro_licencia")} required={!LICENCIA_OPCIONAL} autoFocus />
              </div>
              <div className="field">
                <label htmlFor="licencia_vencimiento">Vencimiento</label>
                <FechaPicker
                  id="licencia_vencimiento"
                  value={form.licencia_vencimiento}
                  min={HOY}
                  // Una licencia vence dentro de los próximos años: sin esto el
                  // desplegable de años arranca cinco atrás, todos inválidos.
                  anios={[ANIO, ANIO + 10]}
                  placeholder="Elegí la fecha"
                  required={!LICENCIA_OPCIONAL}
                  onChange={(fecha) => setForm((prev) => ({ ...prev, licencia_vencimiento: fecha }))}
                />
                <span className="field__hint">Tiene que estar vigente.</span>
              </div>
            </div>
          </section>
        )}

        {paso === 2 && (
          <section className="form-section">
            <p className="form-section__title">Cuenta</p>
            <div className="form-grid">
              <div className="field form-grid__full">
                <label htmlFor="email">Email</label>
                <input id="email" type="email" placeholder="vos@email.com" value={form.email} onChange={set("email")} required autoFocus autoComplete="email" />
              </div>
              <div className="field">
                <label htmlFor="password">Contraseña</label>
                <PasswordInput id="password" placeholder="Mínimo 8 caracteres" value={form.password} onChange={set("password")} required minLength={8} autoComplete="new-password" />
              </div>
              <div className="field">
                <label htmlFor="password2">Repetí la contraseña</label>
                <PasswordInput id="password2" value={form.password2} onChange={set("password2")} required minLength={8} autoComplete="new-password" />
              </div>
            </div>
          </section>
        )}

        {error && <Aviso>{error}</Aviso>}

        <div className="form-actions">
          {paso > 0 ? (
            <button type="button" className="btn" onClick={() => { setError(""); setPaso(paso - 1); }} disabled={loading}>
              <ArrowLeft size={14} /> Atrás
            </button>
          ) : (
            <p className="auth-footer">
              ¿Ya tenés cuenta? <Link href="/login" className="auth-link">Iniciá sesión</Link>
            </p>
          )}
          <button type="submit" className="btn btn--primary btn--lg" disabled={loading}>
            {paso < 2 ? "Continuar" : loading ? "Creando cuenta..." : "Crear cuenta"}
          </button>
        </div>
      </form>
    </AuthShell>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import AuthShell from "@/components/AuthShell";
import { useAuth } from "@/hooks/useAuth";
import { ApiError } from "@/lib/api";
import { mensajeCanje } from "@/lib/canje";
import { apiPyme } from "@/lib/api-pyme";
import { codigoCompleto, formatCodigoInvitacion } from "@/lib/pyme";
import Aviso from "@/components/Aviso";

export default function OnboardingPage() {
  const router = useRouter();
  const { refreshProfile } = useAuth();
  const [modo, setModo] = useState<"crear" | "codigo">("crear");
  const [form, setForm] = useState({ nombre: "", cuit: "" });
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function terminar() {
    await refreshProfile();
    // El layout del panel lee la sesión en el servidor: hay que refrescar.
    router.replace("/panel");
    router.refresh();
  }

  async function crear(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await apiPyme.crearOrganizacion({ nombre: form.nombre.trim(), cuit: form.cuit });
      await terminar();
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 409
          ? err.message
          : err instanceof Error
            ? err.message
            : "No se pudo crear la PyME"
      );
    } finally {
      setLoading(false);
    }
  }

  async function canjear(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await apiPyme.canjear(codigo);
      await terminar();
    } catch (err) {
      setError(mensajeCanje(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      titular={<>Armá tu equipo de <em>choferes</em>.</>}
      bajada="Para empezar, creá tu PyME o sumate a una con el código que te pasó un responsable."
      bullets={[
        "Registrás a tus choferes con un código de invitación",
        "Les asignás los viajes directo y ellos los confirman",
        "Seguimiento en vivo y remito al cerrar",
      ]}
    >
      <h1 className="auth-title">Tu PyME</h1>
      <p className="auth-subtitle">Todavía no pertenecés a ninguna.</p>

      <div className="option-cards onboarding__modos">
        <button type="button" className={`option-card${modo === "crear" ? " is-selected" : ""}`} aria-pressed={modo === "crear"} onClick={() => { setModo("crear"); setError(""); }}>
          <span className="option-card__title">Crear una PyME</span>
          <span className="option-card__desc">Sos el responsable y sumás a tu equipo.</span>
        </button>
        <button type="button" className={`option-card${modo === "codigo" ? " is-selected" : ""}`} aria-pressed={modo === "codigo"} onClick={() => { setModo("codigo"); setError(""); }}>
          <span className="option-card__title">Tengo un código</span>
          <span className="option-card__desc">Te invitó alguien de una PyME.</span>
        </button>
      </div>

      {modo === "crear" ? (
        <form onSubmit={crear} className="auth-form">
          <div className="field">
            <label htmlFor="nombre">Nombre de la PyME</label>
            <input id="nombre" type="text" value={form.nombre} onChange={(e) => setForm((f) => ({ ...f, nombre: e.target.value }))} required autoComplete="organization" />
          </div>
          <div className="field">
            <label htmlFor="cuit">CUIT</label>
            <input id="cuit" type="text" inputMode="numeric" placeholder="30-12345678-9" value={form.cuit} onChange={(e) => setForm((f) => ({ ...f, cuit: e.target.value }))} required />
          </div>
          {error && <Aviso>{error}</Aviso>}
          <button type="submit" className="btn btn--primary btn--full" disabled={loading}>
            {loading ? "Creando..." : "Crear PyME"}
          </button>
        </form>
      ) : (
        <form onSubmit={canjear} className="auth-form">
          <div className="field">
            <label htmlFor="codigo">Código de invitación</label>
            <input id="codigo" type="text" placeholder="XXXXX-XXXXX" value={codigo} onChange={(e) => setCodigo(formatCodigoInvitacion(e.target.value))} required autoComplete="off" />
          </div>
          {error && <Aviso>{error}</Aviso>}
          <button type="submit" className="btn btn--primary btn--full" disabled={loading || !codigoCompleto(codigo)}>
            {loading ? "Verificando..." : "Unirme"}
          </button>
        </form>
      )}
    </AuthShell>
  );
}

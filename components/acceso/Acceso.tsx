"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { homeForRole } from "@/lib/roles";
import { codigoFirebase, mensajeErrorAuth } from "@/lib/errores-auth";
import { LICENCIA_OPCIONAL } from "@/lib/flags";
import { FechaPicker, hoyISO } from "@/components/SelectorFecha";
import GoogleIcon from "@/components/GoogleIcon";
import Isotipo from "@/components/Isotipo";

export type ModoAcceso = "login" | "registro";
export type PerfilRegistro = "pyme" | "conductor";

const HOY = hoyISO();
const ANIO = new Date().getFullYear();

/**
 * Acceso: iniciar sesión y crear cuenta en una sola pantalla, con pestañas. `/login` y `/registro`
 * renderizan esto; al cambiar de pestaña la URL se actualiza sin navegar.
 *
 * La lógica es la de siempre (useAuth): Firebase, `registro-cliente` para la PyME,
 * `registro-conductor` para el chofer, Google con `/completar-registro` si la cuenta no existe.
 * Después de registrarse entra directo.
 */
export default function Acceso({ modoInicial, perfilInicial = "pyme" }: { modoInicial: ModoAcceso; perfilInicial?: PerfilRegistro }) {
  const { registroPendiente, loading: authLoading } = useAuth();
  const router = useRouter();
  const [modo, setModo] = useState<ModoAcceso>(modoInicial);
  const [perfil, setPerfil] = useState<PerfilRegistro>(perfilInicial);

  // Sesión de Firebase sin usuario en el backend (cerró a mitad del registro o primera vez con
  // Google): se termina el registro en vez de volver a loguearse.
  useEffect(() => {
    if (!authLoading && registroPendiente) router.replace("/completar-registro");
  }, [authLoading, registroPendiente, router]);

  function irA(m: ModoAcceso) {
    setModo(m);
    const url = m === "login" ? "/login" : perfil === "conductor" ? "/registro?tipo=conductor" : "/registro";
    window.history.replaceState(null, "", url);
  }
  function elegirPerfil(p: PerfilRegistro) {
    setPerfil(p);
    window.history.replaceState(null, "", p === "conductor" ? "/registro?tipo=conductor" : "/registro");
  }

  const L = modo === "login";

  return (
    <div className="fl ac">
      <div className="ac__ancho">
        <Link href="/" className="ac__marca" aria-label="Fleter, inicio">
          <Isotipo className="ac__iso" />
          <span className="ac__nombre">
            Fleter<em>.</em>
          </span>
        </Link>
      </div>

      <div className="ac__fila">
        <div className="ac__izq">
          <Panel visible={L}>
            <h1 className="ac__h1">
              Tu logística,
              <br />
              <span>de punta</span>
              <br />a punta.
            </h1>
            <div className="ac__pasos">
              <Paso n="01 · ASIGNÁ">Chofer, recorrido y hora en un formulario.</Paso>
              <Paso n="02 · SEGUÍ">Cada chofer en el mapa, con hora estimada.</Paso>
              <Paso n="03 · CERRÁ">Remito y comprobante al terminar.</Paso>
            </div>
          </Panel>
          <Panel visible={!L}>
            <div className="ac__apilado">
              <Panel visible={perfil === "pyme"} vivo>
                <span className="ac__copia">COPIA 1 · PYME</span>
                <h1 className="ac__h1 ac__h1--chico">Para la PyME que manda la mercadería.</h1>
                <p className="ac__bajada">Llevá el control de cada viaje que hacen tus choferes de confianza.</p>
                <ul className="ac__lista">
                  <li>Sumá a tus choferes con un código</li>
                  <li className="is-cuadro">Remito y gasto de cada mes en un solo lugar</li>
                </ul>
              </Panel>
              <Panel visible={perfil === "conductor"} vivo>
                <span className="ac__copia">COPIA 2 · CONDUCTOR</span>
                <h1 className="ac__h1 ac__h1--chico">Para el conductor que hace el viaje.</h1>
                <p className="ac__bajada">Trabajá con las PyMEs de siempre, desde el celular.</p>
                <ul className="ac__lista">
                  <li>Recibí los viajes de tus PyMEs</li>
                  <li>Confirmalos con tu vehículo</li>
                  <li className="is-cuadro">Navegá cada parada y cerrá con el remito</li>
                </ul>
              </Panel>
            </div>
          </Panel>
        </div>

        <div className="ac__tarjeta">
          <div className="ac__cabeza">
            <div role="tablist" aria-label="Acceso" className="ac__selector">
              <span aria-hidden="true" className={`ac__selector-pastilla${L ? "" : " is-der"}`} />
              <button type="button" role="tab" aria-selected={L} className="ac__selector-op" onClick={() => irA("login")}>
                Iniciar sesión
              </button>
              <button type="button" role="tab" aria-selected={!L} className="ac__selector-op" onClick={() => irA("registro")}>
                Crear cuenta
              </button>
            </div>
            <div className="ac__apilado">
              <Panel visible={L} as="h2" className="ac__h2">
                Hola de nuevo
              </Panel>
              <Panel visible={!L} as="h2" className="ac__h2">
                Creá tu cuenta
              </Panel>
            </div>
          </div>
          <div className="ac__cuerpo">
            <div className="ac__corte" aria-hidden="true" />
            {L ? <FormLogin /> : <FormRegistro perfil={perfil} onPerfil={elegirPerfil} />}
          </div>
        </div>
      </div>
    </div>
  );
}

function Panel({
  visible,
  children,
  as: Tag = "div",
  className,
  vivo,
}: {
  visible: boolean;
  children: ReactNode;
  as?: "div" | "h2";
  className?: string;
  vivo?: boolean;
}) {
  return (
    <Tag
      aria-hidden={!visible}
      aria-live={vivo ? "polite" : undefined}
      className={`ac__panel${visible ? " is-visible" : ""}${className ? ` ${className}` : ""}`}
    >
      {children}
    </Tag>
  );
}

function Paso({ n, children }: { n: string; children: ReactNode }) {
  return (
    <div className="ac__paso">
      <span className="ac__paso-n">{n}</span>
      <span className="ac__paso-t">{children}</span>
    </div>
  );
}

function Clave({
  id,
  value,
  onChange,
  placeholder,
  autoComplete,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  autoComplete: string;
}) {
  const [ver, setVer] = useState(false);
  return (
    <div className="ac__clave">
      <input
        id={id}
        className="ac__input"
        type={ver ? "text" : "password"}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        minLength={autoComplete === "new-password" ? 8 : undefined}
        autoComplete={autoComplete}
      />
      <button type="button" className="ac__ver" aria-pressed={ver} onClick={() => setVer((v) => !v)}>
        {ver ? "Ocultar" : "Mostrar"}
      </button>
    </div>
  );
}

function BotonGoogle({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled: boolean }) {
  return (
    <button type="button" className="ac__google" onClick={onClick} disabled={disabled}>
      <GoogleIcon />
      {children}
    </button>
  );
}

function Separador() {
  return <div className="ac__o">o con tu email</div>;
}

function Error({ children }: { children: ReactNode }) {
  return (
    <p className="ac__error" role="alert">
      {children}
    </p>
  );
}

function FormLogin() {
  const { login, loginWithGoogle } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const rol = await login(email, password);
      router.push(rol ? homeForRole(rol) : "/completar-registro");
    } catch (err) {
      setError(mensajeErrorAuth(err, "Error al iniciar sesión"));
      setLoading(false);
    }
  }

  async function google() {
    setError("");
    setLoading(true);
    try {
      const rol = await loginWithGoogle();
      router.push(rol ? homeForRole(rol) : "/completar-registro");
    } catch (err) {
      setError(mensajeErrorAuth(err, "Error con Google"));
      setLoading(false);
    }
  }

  return (
    <form className="ac__form fl-desliza" onSubmit={enviar}>
      <BotonGoogle onClick={google} disabled={loading}>
        Continuar con Google
      </BotonGoogle>
      <Separador />
      <label className="ac__campo">
        Email
        <input
          className="ac__input"
          type="email"
          placeholder="vos@empresa.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
        />
      </label>
      <div className="ac__campo">
        <div className="ac__fila-label">
          <label htmlFor="ac-pass">Contraseña</label>
          <Link href="/recuperar">¿La olvidaste?</Link>
        </div>
        <Clave id="ac-pass" value={password} onChange={setPassword} placeholder="••••••••" autoComplete="current-password" />
      </div>
      {error && <Error>{error}</Error>}
      <button type="submit" className="ac__enviar" disabled={loading}>
        {loading ? "Ingresando…" : "Ingresar"}
      </button>
    </form>
  );
}

function FormRegistro({ perfil, onPerfil }: { perfil: PerfilRegistro; onPerfil: (p: PerfilRegistro) => void }) {
  const { register, registerConductor, loginWithGoogle } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({
    nombre: "",
    apellido: "",
    dni: "",
    telefono: "",
    nro_licencia: "",
    licencia_vencimiento: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState("");
  /** El mail ya tiene cuenta en Firebase: el aviso lleva al login. */
  const [mailEnUso, setMailEnUso] = useState(false);
  const [loading, setLoading] = useState(false);
  const cond = perfil === "conductor";

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((p) => ({ ...p, [k]: e.target.value }));

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError("");
    setMailEnUso(false);
    setLoading(true);
    try {
      if (cond) {
        await registerConductor({
          nombre: form.nombre.trim(),
          apellido: form.apellido.trim(),
          dni: form.dni,
          email: form.email,
          password: form.password,
          telefono: form.telefono || undefined,
          ...(form.nro_licencia.trim() ? { nro_licencia: form.nro_licencia.trim() } : {}),
          ...(form.licencia_vencimiento ? { licencia_vencimiento: new Date(form.licencia_vencimiento).toISOString() } : {}),
        });
        router.push("/conductor");
      } else {
        // Crea la cuenta y deja la sesión iniciada: entra directo, sin pasar por el login.
        const rol = await register({
          nombre: form.nombre.trim(),
          apellido: form.apellido.trim(),
          dni: form.dni,
          email: form.email,
          password: form.password,
        });
        router.push(homeForRole(rol));
      }
    } catch (err) {
      // Si el backend rechaza (p. ej. 409 "El DNI ya esta registrado"), la cuenta de Firebase queda
      // creada y con sesión: corregir y reintentar usa ese usuario.
      setMailEnUso(codigoFirebase(err) === "auth/email-already-in-use");
      setError(mensajeErrorAuth(err, "Error al registrarse"));
      setLoading(false);
    }
  }

  async function google() {
    setError("");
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

  return (
    <form className="ac__form fl-desliza" onSubmit={enviar}>
      <div className="ac__campo">
        <span>¿Cómo vas a usar Fleter?</span>
        <div role="radiogroup" aria-label="Perfil" className="ac__selector ac__selector--chico">
          <span aria-hidden="true" className={`ac__selector-pastilla${cond ? " is-der" : ""}`} />
          <button type="button" role="radio" aria-checked={!cond} className="ac__selector-op" onClick={() => onPerfil("pyme")}>
            Tengo una PyME
          </button>
          <button type="button" role="radio" aria-checked={cond} className="ac__selector-op" onClick={() => onPerfil("conductor")}>
            Soy conductor
          </button>
        </div>
      </div>

      {/* Completar el registro con Google existe sólo para la PyME (`registro-cliente` con token). */}
      {!cond && (
        <>
          <BotonGoogle onClick={google} disabled={loading}>
            Registrarme con Google
          </BotonGoogle>
          <Separador />
        </>
      )}

      <div className="ac__dos">
        <label className="ac__campo">
          Nombre
          <input className="ac__input" type="text" placeholder="Marina" value={form.nombre} onChange={set("nombre")} required autoComplete="given-name" />
        </label>
        <label className="ac__campo">
          Apellido
          <input className="ac__input" type="text" placeholder="Sosa" value={form.apellido} onChange={set("apellido")} required autoComplete="family-name" />
        </label>
      </div>
      <div className="ac__dos">
        <label className="ac__campo">
          DNI
          <input
            className="ac__input"
            type="text"
            inputMode="numeric"
            placeholder="12345678"
            value={form.dni}
            onChange={set("dni")}
            required
            minLength={7}
            maxLength={9}
            pattern="\d{7,9}"
            title="Entre 7 y 9 números, sin puntos"
          />
        </label>
        <label className="ac__campo">
          Email
          <input className="ac__input" type="email" placeholder="vos@empresa.com" value={form.email} onChange={set("email")} required autoComplete="email" />
        </label>
      </div>

      {cond && (
        <>
          <label className="ac__campo">
            <span>
              Teléfono <span className="ac__opc">(recomendado)</span>
            </span>
            <input className="ac__input" type="tel" placeholder="+54 9 11 1234-5678" value={form.telefono} onChange={set("telefono")} autoComplete="tel" />
          </label>
          <div className="ac__dos">
            <label className="ac__campo">
              <span>
                Número de licencia {LICENCIA_OPCIONAL && <span className="ac__opc">(opcional)</span>}
              </span>
              <input className="ac__input" type="text" placeholder="B1234567" value={form.nro_licencia} onChange={set("nro_licencia")} required={!LICENCIA_OPCIONAL} />
            </label>
            <div className="ac__campo">
              <label htmlFor="ac-venc">Vence</label>
              <FechaPicker
                id="ac-venc"
                value={form.licencia_vencimiento}
                min={HOY}
                anios={[ANIO, ANIO + 10]}
                placeholder="Elegí la fecha"
                required={!LICENCIA_OPCIONAL}
                onChange={(fecha) => setForm((p) => ({ ...p, licencia_vencimiento: fecha }))}
              />
            </div>
          </div>
        </>
      )}

      <div className="ac__campo">
        <label htmlFor="ac-pass-nueva">Contraseña</label>
        <Clave id="ac-pass-nueva" value={form.password} onChange={(v) => setForm((p) => ({ ...p, password: v }))} placeholder="Mínimo 8 caracteres" autoComplete="new-password" />
      </div>

      {error && (
        <Error>
          {mailEnUso ? (
            <>
              Ya tenés una cuenta con este mail:{" "}
              <button type="button" className="ac__link" onClick={() => document.querySelector<HTMLButtonElement>(".ac__selector-op")?.click()}>
                iniciá sesión
              </button>
            </>
          ) : (
            error
          )}
        </Error>
      )}

      <button type="submit" className="ac__enviar" disabled={loading}>
        {loading ? "Creando cuenta…" : cond ? "Crear cuenta de conductor" : "Crear cuenta de PyME"}
      </button>
      {cond && <p className="ac__legal">Tu vehículo lo cargás después, desde la app.</p>}
    </form>
  );
}

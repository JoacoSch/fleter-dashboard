"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Info from "@/components/ui/Info";
import Interruptor from "@/components/ui/Interruptor";
import { CLAVE_TEMA } from "@/components/TemaToggle";
import { iniciales } from "@/components/asignar/Pasos";
import { useAuth } from "@/hooks/useAuth";
import { useOrganizacion } from "@/hooks/useOrganizacion";
import { apiPyme } from "@/lib/api-pyme";
import { codigoError } from "@/lib/api";
import { formatCuit } from "@/lib/pyme";
import type { Organizacion } from "@/lib/types-pyme";

const msg = (e: unknown, def: string) => (e instanceof Error ? e.message : def);
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const fechaLarga = (iso: string) => {
  const d = new Date(iso);
  return `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
};
const dni = (s: string) => s.replace(/\D/g, "").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const PROVEEDOR: Record<string, string> = { "google.com": "Google", "apple.com": "Apple", password: "Email y contraseña" };
const ESTADO_PLAN: Record<string, string> = { ACTIVA: "al día", TRIAL: "en prueba", SUSPENDIDA: "suspendido" };

/** El tema vive en `data-theme` sobre <html>; esto lo lee sin romper la hidratación. */
function useTemaOscuro() {
  return useSyncExternalStore(
    (cb) => {
      const o = new MutationObserver(cb);
      o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      return () => o.disconnect();
    },
    () => document.documentElement.dataset.theme === "dark",
    () => false
  );
}

export default function PerfilPage() {
  const router = useRouter();
  const { user, profile, actualizarPerfil, borrarCuenta, logout } = useAuth();
  const { id, esDueno, puede, suscripcion } = useOrganizacion();
  const oscuro = useTemaOscuro();
  /** El perfil MOCK sólo existe en el cliente: sin esto, el HTML del servidor no coincide. */
  const montado = useSyncExternalStore(() => () => {}, () => true, () => false);

  const [org, setOrg] = useState<Organizacion | null>(null);
  const [otrosMiembros, setOtrosMiembros] = useState<number | null>(null);

  // Tus datos
  const [editando, setEditando] = useState(false);
  const [draft, setDraft] = useState({ nombre: "", apellido: "", telefono: "" });
  const [guardando, setGuardando] = useState(false);
  const [errorDatos, setErrorDatos] = useState<string | null>(null);

  // Cuenta
  const [saliendo, setSaliendo] = useState(false);
  const [borrar, setBorrar] = useState<"no" | "confirmar" | "bloqueado">("no");
  const [borrando, setBorrando] = useState(false);
  const [errorBorrar, setErrorBorrar] = useState<{ texto: string; equipo?: boolean; reautenticar?: boolean } | null>(null);

  useEffect(() => {
    if (id == null) return;
    apiPyme.organizacion(id).then(setOrg).catch(() => {});
    if (esDueno) {
      apiPyme
        .miembros(id)
        .then((ms) => setOtrosMiembros(ms.filter((m) => !m.es_dueno).length))
        .catch(() => {});
    }
  }, [id, esDueno]);

  if (!montado || !profile) return null;

  const proveedores = (user?.providerData ?? []).map((p) => PROVEEDOR[p.providerId] ?? p.providerId);
  const plan = org?.suscripcion ?? suscripcion;
  const conFiscales = org?.cuit !== undefined;

  function alternarTema() {
    const nuevo = oscuro ? "light" : "dark";
    document.documentElement.dataset.theme = nuevo;
    try {
      localStorage.setItem(CLAVE_TEMA, nuevo);
    } catch {
      // Sin storage, el tema vale sólo para esta pestaña.
    }
  }

  async function guardar() {
    setGuardando(true);
    setErrorDatos(null);
    try {
      await actualizarPerfil({ nombre: draft.nombre.trim(), apellido: draft.apellido.trim(), telefono: draft.telefono.trim() });
      setEditando(false);
    } catch (e) {
      setErrorDatos(msg(e, "No se pudieron guardar tus datos"));
    } finally {
      setGuardando(false);
    }
  }

  async function confirmarBorrar() {
    setBorrando(true);
    setErrorBorrar(null);
    try {
      await borrarCuenta();
      router.replace("/login");
    } catch (e) {
      const c = codigoError(e);
      if (c === "REAUTENTICAR") setErrorBorrar({ texto: "Por seguridad, volvé a iniciar sesión y probá de nuevo enseguida.", reautenticar: true });
      else if (c === "DUENO_CON_MIEMBROS")
        setErrorBorrar({ texto: "Sos el dueño y tu PyME tiene otros miembros: transferí la PyME antes de borrar tu cuenta.", equipo: true });
      else if (c === "VIAJE_EN_CURSO") setErrorBorrar({ texto: "Tu PyME tiene un viaje en curso: esperá a que termine o cancelalo antes de borrar tu cuenta." });
      else setErrorBorrar({ texto: msg(e, "No se pudo borrar la cuenta") });
      setBorrar("no");
    } finally {
      setBorrando(false);
    }
  }

  const nombrePyme = org?.nombre ?? profile.organizacion?.nombre ?? "tu PyME";

  return (
    <div className="fl fl-pantalla">
      <div className="fl-pagina pe">
        <header className="pe__cabeza">
          <div>
            <h1 className="fl-titulo">Perfil</h1>
            <p className="fl-sub">Tus datos, tu cuenta y tu empresa.</p>
          </div>
          {saliendo ? (
            <div className="pe-salir fl-confirmar" role="alertdialog" aria-label="¿Cerrar sesión?">
              <span className="fl-confirmar__titulo">¿Cerrar sesión?</span>
              <div className="fl-confirmar__acciones">
                <button
                  type="button"
                  className="fl-btn fl-btn--principal fl-btn--chico"
                  onClick={async () => {
                    await logout();
                    router.replace("/login");
                  }}
                >
                  Sí, salir
                </button>
                <button type="button" className="fl-btn fl-btn--secundario fl-btn--chico" onClick={() => setSaliendo(false)}>
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="fl-btn fl-btn--secundario" onClick={() => setSaliendo(true)}>
              Cerrar sesión
            </button>
          )}
        </header>

        <div className="pe__arriba">
          <section className="pe-tarjeta fl-tarjeta">
            <div className="pe-yo">
              <span className="pe-yo__av">{iniciales(profile.nombre, profile.apellido)}</span>
              <h2 className="pe-yo__nombre">
                {profile.nombre} {profile.apellido}
              </h2>
              {!editando && (
                <button
                  type="button"
                  className="fl-btn fl-btn--secundario fl-btn--chico"
                  onClick={() => {
                    setDraft({ nombre: profile.nombre, apellido: profile.apellido, telefono: profile.telefono ?? "" });
                    setEditando(true);
                  }}
                >
                  Editar
                </button>
              )}
            </div>
            {editando ? (
              <div className="eq-celdas">
                {(
                  [
                    ["nombre", "Nombre"],
                    ["apellido", "Apellido"],
                  ] as const
                ).map(([k, l]) => (
                  <label key={k} className="eq-celda">
                    <span className="fl-etiqueta">{l}</span>
                    <input className="fl-campo__control" maxLength={60} value={draft[k]} onChange={(e) => setDraft((d) => ({ ...d, [k]: e.target.value }))} />
                  </label>
                ))}
                <div className="eq-celda">
                  <span className="fl-etiqueta pe-etq">
                    DNI <Info>El DNI no se puede cambiar. Si está mal, escribinos.</Info>
                  </span>
                  <strong className="pe-apagado">{profile.dni ? dni(profile.dni) : "—"}</strong>
                </div>
                <label className="eq-celda">
                  <span className="fl-etiqueta">Teléfono</span>
                  <input className="fl-campo__control" inputMode="tel" maxLength={20} value={draft.telefono} onChange={(e) => setDraft((d) => ({ ...d, telefono: e.target.value }))} />
                </label>
              </div>
            ) : (
              <div className="eq-celdas">
                <Celda l="Nombre" v={profile.nombre} />
                <Celda l="Apellido" v={profile.apellido} />
                <Celda l="DNI" v={profile.dni ? dni(profile.dni) : "—"} />
                <Celda l="Teléfono" v={profile.telefono || "—"} />
              </div>
            )}
            {errorDatos && <p className="fl-error">{errorDatos}</p>}
            {editando && (
              <div className="eq-datos__acciones">
                <button type="button" className="fl-btn fl-btn--secundario" onClick={() => setEditando(false)}>
                  Cancelar
                </button>
                <button type="button" className="fl-btn fl-btn--principal" disabled={guardando || !draft.nombre.trim() || !draft.apellido.trim()} onClick={guardar}>
                  {guardando ? "Guardando…" : "Guardar"}
                </button>
              </div>
            )}
          </section>

          <section className="pe-tarjeta fl-tarjeta">
            <div className="pe-empresa__cabeza">
              <h2 className="pe-h2">Tu empresa</h2>
              {esDueno && <span className="fl-insignia fl-insignia--naranja">Sos el dueño</span>}
              <Link href="/equipo" className="pe-link">
                Ir a Equipo
              </Link>
            </div>
            {!org ? (
              <span className="fl-esq" style={{ height: 180 }} />
            ) : (
              <div className="eq-celdas">
                <Celda l="Nombre" v={org.nombre} />
                {conFiscales && <Celda l="CUIT" v={org.cuit ? formatCuit(org.cuit) : "—"} />}
                {conFiscales && <Celda l="Razón social" v={org.razon_social || "—"} />}
                {conFiscales && <Celda l="Dirección" v={org.direccion || "—"} />}
                {conFiscales && <Celda l="Factura por defecto" v={org.factura_a_por_defecto ? "Con factura A" : "Sin factura A"} />}
                {plan && (
                  <Celda
                    l="Plan"
                    v={`${ESTADO_PLAN[plan.estado] ? ESTADO_PLAN[plan.estado][0].toUpperCase() + ESTADO_PLAN[plan.estado].slice(1) : plan.estado}${
                      plan.dias_restantes != null && plan.puede_operar ? ` · vence en ${plan.dias_restantes} ${plan.dias_restantes === 1 ? "día" : "días"}` : ""
                    }`}
                  />
                )}
              </div>
            )}
            {org && !conFiscales && !puede("GESTIONAR_VIAJES") && <p className="eq-nota">Los datos fiscales los ven el dueño y quienes gestionan viajes.</p>}
          </section>
        </div>

        <section className="pe-cuenta fl-tarjeta">
          <div className="pe-cuenta__izq">
            <h2 className="pe-h2">Cuenta</h2>
            <Fila l="Email" v={profile.email} />
            {proveedores.length > 0 && (
              <Fila
                l={
                  <>
                    Entrás con <Info>Para cambiar la contraseña, usá «¿Olvidaste tu contraseña?» al iniciar sesión.</Info>
                  </>
                }
                v={proveedores.join(" · ")}
              />
            )}
            {profile.fecha_registro && <Fila l="Miembro desde" v={fechaLarga(profile.fecha_registro)} />}
            <div className="pe-fila">
              <span className="fl-etiqueta">Tema oscuro</span>
              <Interruptor etiqueta="Tema oscuro" activo={oscuro} onCambiar={alternarTema} />
            </div>
          </div>

          <div className="pe-cuenta__der">
            <span className="fl-etiqueta pe-peligro">Borrar la cuenta</span>
            <p className="pe-texto">Se borran tus datos y salís de la PyME. Los viajes que asignaste quedan en la PyME.</p>
            {borrar === "bloqueado" ? (
              <div className="fl-confirmar" role="alertdialog" aria-label="Todavía no podés borrar tu cuenta">
                <span className="fl-confirmar__titulo">Todavía no podés borrar tu cuenta</span>
                <span className="pe-conf">Sos el dueño de {nombrePyme}. Primero transferí la PyME a otro miembro desde Equipo. Después vas a poder borrar tu cuenta.</span>
                <div className="fl-confirmar__acciones">
                  <button type="button" className="fl-btn fl-btn--secundario fl-btn--chico" onClick={() => setBorrar("no")}>
                    Entendido
                  </button>
                  <Link href="/equipo" className="fl-btn fl-btn--principal fl-btn--chico">
                    Ir a Equipo
                  </Link>
                </div>
              </div>
            ) : borrar === "confirmar" ? (
              <div className="fl-confirmar" role="alertdialog" aria-label="¿Borrar tu cuenta?">
                <span className="fl-confirmar__titulo">¿Borrar tu cuenta?</span>
                <span className="pe-conf">
                  {esDueno
                    ? `Sos el único miembro de ${nombrePyme}: al borrar tu cuenta, la PyME queda suspendida y nadie más puede entrar. No se puede deshacer.`
                    : "No se puede deshacer. Para volver a usar Fleter vas a tener que registrarte de nuevo."}
                </span>
                <div className="fl-confirmar__acciones">
                  <button type="button" className="fl-btn fl-btn--peligro fl-btn--chico" disabled={borrando} onClick={confirmarBorrar}>
                    {borrando ? "Borrando…" : "Sí, borrar mi cuenta"}
                  </button>
                  <button type="button" className="fl-btn fl-btn--secundario fl-btn--chico" disabled={borrando} onClick={() => setBorrar("no")}>
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="fl-btn fl-btn--peligro-borde"
                onClick={() => {
                  setErrorBorrar(null);
                  setBorrar(esDueno && (otrosMiembros ?? 0) > 0 ? "bloqueado" : "confirmar");
                }}
              >
                Borrar mi cuenta
              </button>
            )}
            {errorBorrar && (
              <div className="pe-error">
                <p className="fl-error">{errorBorrar.texto}</p>
                {errorBorrar.equipo && (
                  <Link href="/equipo" className="pe-link">
                    Ir a Equipo
                  </Link>
                )}
                {errorBorrar.reautenticar && (
                  <button
                    type="button"
                    className="fl-btn fl-btn--secundario fl-btn--chico"
                    onClick={async () => {
                      await logout();
                      router.replace("/login");
                    }}
                  >
                    Volver a iniciar sesión
                  </button>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function Celda({ l, v }: { l: string; v: string }) {
  return (
    <div className="eq-celda">
      <span className="fl-etiqueta">{l}</span>
      <strong>{v}</strong>
    </div>
  );
}

function Fila({ l, v }: { l: ReactNode; v: string }) {
  return (
    <div className="pe-fila">
      <span className="fl-etiqueta pe-etq">{l}</span>
      <strong>{v}</strong>
    </div>
  );
}

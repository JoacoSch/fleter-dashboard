"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Plus } from "lucide-react";
import Aviso from "@/components/Aviso";
import Capsula from "@/components/ui/Capsula";
import ConfirmarEnLinea from "@/components/ui/ConfirmarEnLinea";
import Info from "@/components/ui/Info";
import Interruptor from "@/components/ui/Interruptor";
import Recibo, { Corte } from "@/components/ui/Recibo";
import { iniciales } from "@/components/asignar/Pasos";
import { useAuth } from "@/hooks/useAuth";
import { useOrganizacion } from "@/hooks/useOrganizacion";
import { useCelular } from "@/hooks/useCelular";
import { AccionArriba, BarraArriba, PaginaCelular, PieFijo } from "@/components/celular/Barras";
import { Avatar, Dato, Fila, Grupo } from "@/components/celular/Lista";
import Segmentado from "@/components/celular/Segmentado";
import { apiPyme } from "@/lib/api-pyme";
import { formatCuit, normalizarCuit } from "@/lib/pyme";
import { alternarPermiso, NOMBRE, textoHistorial } from "@/lib/equipo";
import { PERMISOS, type EntradaHistorial, type InvitacionCreada, type Miembro, type Organizacion, type Permiso } from "@/lib/types-pyme";

const AYUDA: Record<Permiso, string> = {
  VER_VIAJES: "Ve los viajes, las series, los lugares y la facturación.",
  GESTIONAR_VIAJES: "Asigna, edita y cancela viajes, y arma series y lugares. Incluye Ver viajes.",
  ANALYTICS: "Ve el panel de Analytics con lo gastado y cómo vienen los viajes.",
  CHOFERES: "Invita y desvincula choferes.",
};
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const fechaCorta = (iso: string) => {
  const d = new Date(iso);
  return `${d.getDate()} ${MESES[d.getMonth()]} ${d.getFullYear()}`;
};
const msg = (e: unknown, def: string) => (e instanceof Error ? e.message : def);

type Pestana = "miembros" | "invitar" | "datos" | "historial";

export default function EquipoPage() {
  const { profile, refreshProfile } = useAuth();
  const { id, esDueno, puede, loading } = useOrganizacion();
  const veDatos = esDueno || puede("GESTIONAR_VIAJES");

  const [pestana, setPestana] = useState<Pestana>("miembros");
  const [miembros, setMiembros] = useState<Miembro[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const recargar = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    if (id == null) return;
    let vivo = true;
    apiPyme
      .miembros(id)
      .then((m) => vivo && setMiembros(m))
      .catch((e) => vivo && setError(msg(e, "No se pudo cargar el equipo")));
    return () => {
      vivo = false;
    };
  }, [id, version]);

  const celular = useCelular();
  if (celular) {
    return (
      <EquipoCelular
        orgId={loading ? null : id}
        miembros={miembros}
        error={error}
        esDueno={esDueno}
        veDatos={veDatos}
        miId={profile?.id_usuario}
        nombrePyme={profile?.organizacion?.nombre}
        onCambio={(m2) => setMiembros((ms) => (ms ?? []).map((x) => (x.id_usuario === m2.id_usuario ? m2 : x)))}
        onRecargar={async () => {
          recargar();
          await refreshProfile();
        }}
        onGuardado={refreshProfile}
      />
    );
  }

  const items = [
    { id: "miembros", label: "Miembros", extra: miembros ? <span className="ch__n">{miembros.length}</span> : undefined },
    ...(esDueno ? [{ id: "invitar", label: "Invitar" }] : []),
    ...(veDatos ? [{ id: "datos", label: "Datos de la PyME" }] : []),
    ...(esDueno ? [{ id: "historial", label: "Historial" }] : []),
  ];

  return (
    <div className="fl fl-pantalla">
      <div className="fl-pagina eq">
        <header className="eq__cabeza">
          <h1 className="fl-titulo">Equipo</h1>
          <p className="fl-sub">Tu PyME, quiénes la usan y qué puede hacer cada uno. Solo el dueño da y saca permisos.</p>
        </header>
        {items.length > 1 && (
          <Capsula etiqueta="Secciones del equipo" items={items} activo={pestana} onElegir={(p) => setPestana(p as Pestana)} ancho={150} className="eq__capsula" />
        )}
        {error && <Aviso>{error}</Aviso>}

        {id != null && !loading && (
          <>
            {pestana === "miembros" &&
              (miembros === null ? (
                <div className="eq__grilla">
                  {[0, 1, 2, 3].map((i) => (
                    <span key={i} className="fl-esq" style={{ height: 190, borderRadius: 20 }} />
                  ))}
                </div>
              ) : (
                <div className="eq__grilla">
                  {[...miembros].sort((a, b) => Number(!!b.es_dueno) - Number(!!a.es_dueno)).map((m) => (
                    <TarjetaMiembro
                      key={m.id_usuario}
                      orgId={id}
                      m={m}
                      soyYo={m.id_usuario === profile?.id_usuario}
                      soyDueno={esDueno}
                      unicoMiembro={miembros.length === 1}
                      onCambio={(m2) => setMiembros((ms) => (ms ?? []).map((x) => (x.id_usuario === m2.id_usuario ? m2 : x)))}
                      onRecargar={async () => {
                        recargar();
                        await refreshProfile();
                      }}
                    />
                  ))}
                </div>
              ))}
            {pestana === "invitar" && esDueno && <Invitar orgId={id} />}
            {pestana === "datos" && veDatos && <DatosPyme orgId={id} edita={esDueno} onGuardado={refreshProfile} />}
            {pestana === "historial" && esDueno && <Historial orgId={id} />}
          </>
        )}
      </div>
    </div>
  );
}

function TarjetaMiembro({
  orgId,
  m,
  soyYo,
  soyDueno,
  unicoMiembro,
  onCambio,
  onRecargar,
}: {
  orgId: number;
  m: Miembro;
  soyYo: boolean;
  soyDueno: boolean;
  unicoMiembro: boolean;
  onCambio: (m: Miembro) => void;
  onRecargar: () => Promise<void>;
}) {
  const { confirmar, setConfirmar, ocupado, error, dueno, efectivos, editable, contacto, permiso, hacer } = useMiembro(
    orgId,
    m,
    soyDueno,
    onCambio,
    onRecargar,
  );

  return (
    <article className={`eq-tarjeta fl-tarjeta${soyYo ? " is-yo" : ""}`}>
      <div className="eq-tarjeta__cabeza">
        <span className="ch-av ch-av--medio">{iniciales(m.nombre, m.apellido)}</span>
        <div className="eq-tarjeta__nombre">
          <strong>
            {m.nombre} {m.apellido}
            {soyYo && <span className="eq-vos"> (vos)</span>}
          </strong>
          {contacto && <small>{contacto}</small>}
        </div>
        {dueno ? (
          <span className="fl-insignia fl-insignia--naranja">Dueño</span>
        ) : (
          <span className="fl-insignia">{efectivos.length === 0 ? "Sin permisos" : `${efectivos.length} ${efectivos.length === 1 ? "permiso" : "permisos"}`}</span>
        )}
      </div>

      {dueno ? (
        <p className="eq-tarjeta__texto">Tiene todos los permisos y es el único que invita, saca gente y cambia permisos.</p>
      ) : (
        <div className="eq-permisos" role="group" aria-label={`Permisos de ${m.nombre}`}>
          {PERMISOS.map((p) => {
            const on = efectivos.includes(p);
            return (
              <button key={p} type="button" className="eq-permiso" aria-pressed={on} disabled={!editable} onClick={() => permiso(p)}>
                {on ? <Check size={13} strokeWidth={3} /> : <Plus size={13} strokeWidth={3} />}
                {NOMBRE[p]}
              </button>
            );
          })}
        </div>
      )}
      {error && <p className="fl-error">{error}</p>}

      <div className="eq-tarjeta__pie">
        {confirmar ? (
          <ConfirmarEnLinea
            titulo={
              confirmar === "transferir"
                ? `¿Transferir la PyME a ${m.nombre}?`
                : confirmar === "sacar"
                  ? `¿Sacar a ${m.nombre} de la PyME?`
                  : "¿Salir de la PyME?"
            }
            confirmar={confirmar === "transferir" ? "Sí, transferir" : confirmar === "sacar" ? "Sí, sacar" : "Sí, salir"}
            ocupado={ocupado}
            onConfirmar={hacer}
            onCancelar={() => setConfirmar(null)}
          >
            <span className="eq-conf">
              {confirmar === "transferir"
                ? `${m.nombre} pasa a ser el dueño y vos quedás como miembro con todos los permisos. Solo ${m.nombre} va a poder devolvértela.`
                : confirmar === "sacar"
                  ? "Pierde el acceso a la PyME. Para volver necesita un código nuevo."
                  : "Vas a perder el acceso hasta que te pasen un código nuevo."}
            </span>
          </ConfirmarEnLinea>
        ) : (
          <>
            <span className="eq-desde">Desde el {fechaCorta(m.fecha_alta)}</span>
            <span className="eq-acciones">
              {editable && (
                <>
                  <button type="button" className="fl-btn fl-btn--peligro-texto" onClick={() => setConfirmar("transferir")}>
                    Transferir la PyME
                  </button>
                  <button type="button" className="fl-btn fl-btn--peligro-texto" onClick={() => setConfirmar("sacar")}>
                    Sacar de la PyME
                  </button>
                </>
              )}
              {soyYo &&
                (dueno ? (
                  <span className="ch-ficha__des">
                    <button type="button" className="fl-btn fl-btn--peligro-borde fl-btn--chico" disabled>
                      Salir de la PyME
                    </button>
                    <Info>{unicoMiembro ? "Sos el único miembro: para irte tenés que borrar tu cuenta desde Perfil." : "Sos el dueño: primero transferí la PyME a otro miembro."}</Info>
                  </span>
                ) : (
                  <button type="button" className="fl-btn fl-btn--peligro-borde fl-btn--chico" onClick={() => setConfirmar("salir")}>
                    Salir de la PyME
                  </button>
                ))}
            </span>
          </>
        )}
      </div>
    </article>
  );
}

function Invitar({ orgId }: { orgId: number }) {
  const { permisos, setPermisos, inv, setInv, ocupado, error, copiado, copiar, generar, con } = useInvitarMiembro(orgId);

  return (
    <Recibo className="eq-invitar fl-entra" cuerpo="eq-invitar__cuerpo">
      <h2 className="eq__sub">Invitar a alguien</h2>
      <p className="fl-sub">Elegí qué va a poder hacer. Después lo podés cambiar.</p>
      <div className="eq-interruptores">
        {PERMISOS.map((p) => (
          <div key={p} className="eq-interruptor">
            <span className="eq-interruptor__nombre">
              {NOMBRE[p]} <Info>{AYUDA[p]}</Info>
            </span>
            <Interruptor
              etiqueta={NOMBRE[p]}
              activo={permisos.includes(p)}
              onCambiar={() => {
                setPermisos((ps) => alternarPermiso(ps, p));
                setInv(null);
              }}
            />
          </div>
        ))}
      </div>
      <Corte />
      {error && <p className="fl-error">{error}</p>}
      {inv ? (
        <div className="fl-imprime">
          <div className="ch-inv__codigo">
            <strong>{inv.codigo}</strong>
            <button type="button" className="fl-btn fl-btn--secundario" onClick={copiar}>
              {copiado ? "¡Copiado!" : "Copiar"}
            </button>
          </div>
          <p className="ch-inv__nota">
            Entra con: {con.length ? con.join(" · ") : "sin permisos"}. Sirve una vez y vence en 72 h. No lo vas a poder ver de nuevo.
          </p>
        </div>
      ) : (
        <button type="button" className="fl-btn fl-btn--principal" disabled={ocupado} onClick={generar}>
          {ocupado ? "Generando…" : "Generar código"}
        </button>
      )}
    </Recibo>
  );
}

function DatosPyme({ orgId, edita, onGuardado }: { orgId: number; edita: boolean; onGuardado: () => Promise<void> }) {
  const [org, setOrg] = useState<Organizacion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editando, setEditando] = useState(false);
  const [draft, setDraft] = useState({ nombre: "", cuit: "", razon_social: "", direccion: "" });
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    apiPyme
      .organizacion(orgId)
      .then(setOrg)
      .catch((e) => setError(msg(e, "No se pudieron cargar los datos")));
  }, [orgId]);

  async function guardar(cambios: Parameters<typeof apiPyme.editarOrganizacion>[1]) {
    setGuardando(true);
    setError(null);
    try {
      setOrg(await apiPyme.editarOrganizacion(orgId, cambios));
      setEditando(false);
      await onGuardado();
    } catch (e) {
      setError(msg(e, "No se pudo guardar"));
    } finally {
      setGuardando(false);
    }
  }

  if (!org) return error ? <Aviso>{error}</Aviso> : <span className="fl-esq eq-datos" style={{ height: 300, borderRadius: 20 }} />;

  const cuitOk = normalizarCuit(draft.cuit).length === 11;
  const facturaA = !!org.factura_a_por_defecto;

  return (
    <section className="eq-datos fl-tarjeta fl-entra">
      <div className="eq-datos__cabeza">
        <h2 className="eq__sub">Datos de la PyME</h2>
        {edita && !editando && (
          <button
            type="button"
            className="fl-btn fl-btn--secundario fl-btn--chico"
            onClick={() => {
              setDraft({ nombre: org.nombre, cuit: org.cuit ?? "", razon_social: org.razon_social ?? "", direccion: org.direccion ?? "" });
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
              ["cuit", "CUIT"],
              ["razon_social", "Razón social"],
              ["direccion", "Dirección"],
            ] as const
          ).map(([k, l]) => (
            <label key={k} className="eq-celda">
              <span className="fl-etiqueta">{l}</span>
              <input
                className="fl-campo__control"
                value={draft[k]}
                inputMode={k === "cuit" ? "numeric" : undefined}
                onChange={(e) => setDraft((d) => ({ ...d, [k]: e.target.value }))}
              />
            </label>
          ))}
        </div>
      ) : (
        <div className="eq-celdas">
          <Celda l="Nombre" v={org.nombre} />
          <Celda l="CUIT" v={org.cuit ? formatCuit(org.cuit) : "—"} />
          <Celda l="Razón social" v={org.razon_social || "—"} />
          <Celda l="Dirección" v={org.direccion || "—"} />
        </div>
      )}
      <div className="eq-factura">
        <div>
          <span className="fl-etiqueta eq-etq">
            Factura por defecto <Info>Con qué factura salen los viajes si al asignarlos no elegís otra.</Info>
          </span>
          <strong>{facturaA ? "Con factura A" : "Sin factura A"}</strong>
        </div>
        <Interruptor etiqueta="Factura A por defecto" activo={facturaA} disabled={!edita || guardando} onCambiar={() => guardar({ factura_a_por_defecto: !facturaA })} />
      </div>
      {error && <p className="fl-error">{error}</p>}
      {editando ? (
        <div className="eq-datos__acciones">
          {!cuitOk && <span className="fl-error">El CUIT tiene 11 números.</span>}
          <button type="button" className="fl-btn fl-btn--secundario" onClick={() => setEditando(false)}>
            Cancelar
          </button>
          <button
            type="button"
            className="fl-btn fl-btn--principal"
            disabled={guardando || !cuitOk || !draft.nombre.trim()}
            onClick={() =>
              guardar({
                nombre: draft.nombre.trim(),
                cuit: normalizarCuit(draft.cuit),
                razon_social: draft.razon_social.trim() || null,
                direccion: draft.direccion.trim() || null,
              })
            }
          >
            {guardando ? "Guardando…" : "Guardar"}
          </button>
        </div>
      ) : (
        !edita && <p className="eq-nota">Solo el dueño los puede editar.</p>
      )}
    </section>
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

function Historial({ orgId }: { orgId: number }) {
  const { items, total, cargando, error, verMas } = useHistorial(orgId);

  return (
    <section className="eq-historial fl-tarjeta fl-entra">
      <h2 className="eq__sub">Cambios de permisos</h2>
      {error && <p className="fl-error">{error}</p>}
      {items === null ? (
        [0, 1, 2].map((i) => <span key={i} className="fl-esq" style={{ height: 44, margin: "8px 0" }} />)
      ) : items.length === 0 ? (
        <p className="fl-sub">Todavía no hubo cambios.</p>
      ) : (
        <ul>
          {items.map((h) => (
            <li key={h.id_historial} className="eq-hist">
              <span className="eq-hist__punto" />
              <span className="eq-hist__txt">
                <strong>{textoHistorial(h)}</strong>
                <small>{h.actor ? `Por ${h.actor.nombre}` : "Lo hizo Fleter"}</small>
              </span>
              <time className="eq-hist__fecha">{horaHistorial(h.fecha)}</time>
            </li>
          ))}
        </ul>
      )}
      {items && items.length < total && (
        <button
          type="button"
          className="fl-btn fl-btn--secundario fl-btn--chico eq-mas"
          disabled={cargando}
          onClick={verMas}
        >
          {cargando ? "Cargando…" : "Ver más"}
        </button>
      )}
    </section>
  );
}

/** Permisos y acciones sobre un miembro (compu y celu). */
function useMiembro(orgId: number, m: Miembro, soyDueno: boolean, onCambio: (m: Miembro) => void, onRecargar: () => Promise<void>) {
  const router = useRouter();
  const { refreshProfile } = useAuth();
  const [confirmar, setConfirmar] = useState<"transferir" | "sacar" | "salir" | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dueno = m.es_dueno ?? m.rol === "RESPONSABLE";
  const elegidos = m.permisos ?? [];
  const efectivos = m.permisos_efectivos ?? elegidos;
  const editable = soyDueno && !dueno;
  const contacto = [m.email, m.telefono].filter(Boolean).join(" · ");

  async function permiso(p: Permiso) {
    const nuevos = alternarPermiso(elegidos, p);
    const antes = m;
    onCambio({ ...m, permisos: nuevos, permisos_efectivos: nuevos });
    setError(null);
    try {
      const r = await apiPyme.editarPermisos(orgId, m.id_usuario, nuevos);
      onCambio({ ...m, permisos: r.permisos, permisos_efectivos: r.permisos_efectivos });
    } catch (e) {
      onCambio(antes);
      setError(msg(e, "No se pudieron cambiar los permisos"));
    }
  }

  /** Devuelve `true` si terminó bien (el celu vuelve a la lista). */
  async function hacer(): Promise<boolean> {
    setOcupado(true);
    setError(null);
    try {
      if (confirmar === "transferir") await apiPyme.transferir(orgId, m.id_usuario);
      if (confirmar === "sacar") await apiPyme.eliminarMiembro(orgId, m.id_usuario);
      if (confirmar === "salir") {
        await apiPyme.salir(orgId);
        await refreshProfile();
        router.replace("/onboarding");
        return true;
      }
      setConfirmar(null);
      await onRecargar();
      return true;
    } catch (e) {
      setError(msg(e, "No se pudo completar"));
      setConfirmar(null);
      return false;
    } finally {
      setOcupado(false);
    }
  }

  return { confirmar, setConfirmar, ocupado, error, dueno, efectivos, editable, contacto, permiso, hacer };
}

function useInvitarMiembro(orgId: number) {
  const [permisos, setPermisos] = useState<Permiso[]>(["VER_VIAJES", "ANALYTICS"]);
  const [inv, setInv] = useState<InvitacionCreada | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  async function generar() {
    setOcupado(true);
    setError(null);
    setCopiado(false);
    try {
      setInv(await apiPyme.crearInvitacion(orgId, "MIEMBRO", permisos));
    } catch (e) {
      setError(msg(e, "No se pudo crear el código"));
    } finally {
      setOcupado(false);
    }
  }
  function copiar() {
    if (!inv) return;
    void navigator.clipboard?.writeText(inv.codigo);
    setCopiado(true);
  }
  const con = (inv?.permisos ?? permisos).map((p) => NOMBRE[p]);
  return { permisos, setPermisos, inv, setInv, ocupado, error, copiado, copiar, generar, con };
}

function useHistorial(orgId: number) {
  const LIMITE = 20;
  const [items, setItems] = useState<EntradaHistorial[] | null>(null);
  const [total, setTotal] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    apiPyme
      .historialPermisos(orgId, pagina, LIMITE)
      .then((h) => {
        if (!vivo) return;
        setItems((xs) => (pagina === 1 ? h.items : [...(xs ?? []), ...h.items]));
        setTotal(h.total);
        setCargando(false);
      })
      .catch((e) => {
        if (!vivo) return;
        setError(msg(e, "No se pudo cargar el historial"));
        setCargando(false);
      });
    return () => {
      vivo = false;
    };
  }, [orgId, pagina]);

  return {
    items,
    total,
    cargando,
    error,
    verMas: () => {
      setCargando(true);
      setPagina((p) => p + 1);
    },
  };
}

/** "12 dic · 16:40", en hora de Argentina. */
function horaHistorial(iso: string) {
  const d = new Date(iso);
  const f = new Intl.DateTimeFormat("es-AR", { timeZone: "America/Argentina/Buenos_Aires", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d);
  const v = (t: string) => f.find((x) => x.type === t)?.value ?? "";
  return `${v("day")} ${v("month").replace(".", "")} · ${v("hour")}:${v("minute")}`;
}

/** Textos de los permisos en el celu (capturas de "08 Equipo/celular"). */
const AYUDA_CEL: Record<Permiso, string> = {
  VER_VIAJES: "Ve los viajes, el seguimiento en vivo y los remitos. No asigna ni cancela.",
  GESTIONAR_VIAJES: "Asigna, edita, reasigna y cancela viajes y series. Incluye ver viajes.",
  ANALYTICS: "Ve los gastos y las métricas de la PyME.",
  CHOFERES: "Invita y desvincula choferes.",
};

type PaginaEquipo = { tipo: "miembro"; id: number } | { tipo: "invitar" } | { tipo: "datos" } | { tipo: "historial" } | null;

/**
 * Equipo en el celu: lista de miembros con un resumen de sus permisos; al tocar uno se abren sus
 * permisos con interruptores, «Transferir la PyME» y «Sacar de la PyME». «+ Invitar», «Datos de la
 * PyME» e «Historial de permisos» abren su pantalla.
 */
function EquipoCelular({
  orgId,
  miembros,
  error,
  esDueno,
  veDatos,
  miId,
  nombrePyme,
  onCambio,
  onRecargar,
  onGuardado,
}: {
  orgId: number | null;
  miembros: Miembro[] | null;
  error: string | null;
  esDueno: boolean;
  veDatos: boolean;
  miId: number | undefined;
  nombrePyme: string | undefined;
  onCambio: (m: Miembro) => void;
  onRecargar: () => Promise<void>;
  onGuardado: () => Promise<void>;
}) {
  const [pagina, setPagina] = useState<PaginaEquipo>(null);
  const ordenados = [...(miembros ?? [])].sort((a, b) => Number(!!b.es_dueno) - Number(!!a.es_dueno));
  const yo = ordenados.find((m) => m.id_usuario === miId) ?? null;
  const elegido = pagina?.tipo === "miembro" ? ordenados.find((m) => m.id_usuario === pagina.id) ?? null : null;
  const resumen = (m: Miembro) => {
    if (m.es_dueno ?? m.rol === "RESPONSABLE") return "Todos los permisos";
    const ps = m.permisos_efectivos ?? m.permisos ?? [];
    return ps.length ? ps.map((p) => NOMBRE[p]).join(" · ") : "Sin permisos";
  };

  return (
    <div className="fl fl-pantalla cel-pantalla">
      <BarraArriba
        titulo="Equipo"
        sub={nombrePyme}
        volver="/mas"
        accion={esDueno && orgId != null ? <AccionArriba onClick={() => setPagina({ tipo: "invitar" })}>+ Invitar</AccionArriba> : undefined}
      />
      <div className="cel-cuerpo">
        {error && <Aviso>{error}</Aviso>}
        {miembros === null ? (
          [0, 1, 2].map((i) => <span key={i} className="fl-esq" style={{ height: 70, borderRadius: 16 }} />)
        ) : (
          <Grupo titulo={`Miembros (${miembros.length})`}>
            {ordenados.map((m) => {
              const dueno = m.es_dueno ?? m.rol === "RESPONSABLE";
              const nombre = `${m.nombre} ${m.apellido}`;
              return (
                <Fila
                  key={m.id_usuario}
                  onClick={() => setPagina({ tipo: "miembro", id: m.id_usuario })}
                  icono={<Avatar nombre={nombre} tono={dueno ? "lleno" : "suave"} />}
                  titulo={`${nombre}${m.id_usuario === miId ? " (vos)" : ""}`}
                  sub={resumen(m)}
                  derecha={dueno ? <span className="cel-insignia cel-insignia--naranja">Dueño</span> : undefined}
                />
              );
            })}
          </Grupo>
        )}

        {(veDatos || esDueno) && (
          <Grupo titulo="Tu PyME">
            {veDatos && <Fila titulo="Datos de la PyME" sub="Nombre, CUIT, dirección y factura" onClick={() => setPagina({ tipo: "datos" })} />}
            {esDueno && <Fila titulo="Historial de permisos" sub="Quién cambió qué y cuándo" onClick={() => setPagina({ tipo: "historial" })} />}
          </Grupo>
        )}

        {yo && orgId != null && <SalirCelular orgId={orgId} yo={yo} unico={ordenados.length === 1} onCambio={onCambio} onRecargar={onRecargar} />}
      </div>

      {elegido && orgId != null && (
        <MiembroCelular
          orgId={orgId}
          m={elegido}
          soyYo={elegido.id_usuario === miId}
          soyDueno={esDueno}
          onCambio={onCambio}
          onRecargar={onRecargar}
          onVolver={() => setPagina(null)}
        />
      )}
      {pagina?.tipo === "invitar" && orgId != null && <InvitarCelular orgId={orgId} onVolver={() => setPagina(null)} />}
      {pagina?.tipo === "datos" && orgId != null && <DatosCelular orgId={orgId} edita={esDueno} onGuardado={onGuardado} onVolver={() => setPagina(null)} />}
      {pagina?.tipo === "historial" && orgId != null && <HistorialCelular orgId={orgId} onVolver={() => setPagina(null)} />}
    </div>
  );
}

/** «Salir de la PyME»: deshabilitado para el dueño (primero tiene que transferir). */
function SalirCelular({ orgId, yo, unico, onCambio, onRecargar }: { orgId: number; yo: Miembro; unico: boolean; onCambio: (m: Miembro) => void; onRecargar: () => Promise<void> }) {
  const x = useMiembro(orgId, yo, false, onCambio, onRecargar);
  return (
    <>
      {x.error && <p className="fl-error">{x.error}</p>}
      <button type="button" className="cel-peligro" aria-disabled={x.dueno} onClick={() => !x.dueno && x.setConfirmar("salir")}>
        <strong>Salir de la PyME</strong>
        <span>
          {x.dueno
            ? unico
              ? "Sos el único miembro: para irte tenés que borrar tu cuenta desde Perfil."
              : "Sos el dueño: primero transferí la PyME a otro miembro."
            : "Vas a perder el acceso hasta que te pasen un código nuevo."}
        </span>
      </button>
      {x.confirmar === "salir" && (
        <ConfirmarEnLinea titulo="¿Salir de la PyME?" confirmar="Salir" ocupado={x.ocupado} onConfirmar={() => void x.hacer()} onCancelar={() => x.setConfirmar(null)}>
          <p>Vas a perder el acceso hasta que te pasen un código nuevo.</p>
        </ConfirmarEnLinea>
      )}
    </>
  );
}

function MiembroCelular({
  orgId,
  m,
  soyYo,
  soyDueno,
  onCambio,
  onRecargar,
  onVolver,
}: {
  orgId: number;
  m: Miembro;
  soyYo: boolean;
  soyDueno: boolean;
  onCambio: (m: Miembro) => void;
  onRecargar: () => Promise<void>;
  onVolver: () => void;
}) {
  const x = useMiembro(orgId, m, soyDueno, onCambio, onRecargar);
  const nombre = `${m.nombre} ${m.apellido}`;
  return (
    <PaginaCelular>
      <BarraArriba titulo={nombre} onVolver={onVolver} />
      <div className="cel-pagina__scroll">
        <div className="cel-cuerpo">
          <div className="cel-ficha">
            <Avatar nombre={nombre} tono={x.dueno ? "lleno" : "suave"} grande />
            <h2 className="fl-titulo cel-ficha__nombre">
              {nombre}
              {soyYo ? " (vos)" : ""}
            </h2>
            {x.contacto && <span className="cel-ficha__sub">{x.contacto}</span>}
            <span className="cel-ficha__chico">Miembro desde el {fechaCorta(m.fecha_alta)}</span>
            {x.dueno && <span className="cel-insignia cel-insignia--naranja">Dueño</span>}
          </div>

          {x.dueno ? (
            <p className="cel-nota">Tiene todos los permisos y es el único que invita, saca gente y cambia permisos.</p>
          ) : (
            <Grupo titulo="Permisos" pie="Sin permisos, solo ve el nombre de la PyME, quién es el dueño y los miembros.">
              {PERMISOS.map((p) => (
                <Fila
                  key={p}
                  titulo={NOMBRE[p]}
                  sub={AYUDA_CEL[p]}
                  derecha={<Interruptor etiqueta={NOMBRE[p]} activo={x.efectivos.includes(p)} disabled={!x.editable} onCambiar={() => x.permiso(p)} />}
                />
              ))}
            </Grupo>
          )}
          {x.error && <p className="fl-error">{x.error}</p>}

          {x.editable && (
            <Grupo>
              <Fila titulo={`Transferir la PyME a ${m.nombre}`} sub="Pasa a ser el dueño. Vos quedás como miembro" onClick={() => x.setConfirmar("transferir")} />
              <Fila titulo="Sacar de la PyME" tono="peligro" flecha={false} onClick={() => x.setConfirmar("sacar")} />
            </Grupo>
          )}
        </div>
      </div>
      {(x.confirmar === "transferir" || x.confirmar === "sacar") && (
        <ConfirmarEnLinea
          titulo={x.confirmar === "transferir" ? `¿Transferir la PyME a ${m.nombre}?` : `¿Sacar a ${m.nombre} de la PyME?`}
          confirmar={x.confirmar === "transferir" ? "Transferir" : "Sacar de la PyME"}
          ocupado={x.ocupado}
          onConfirmar={async () => {
            if (await x.hacer()) onVolver();
          }}
          onCancelar={() => x.setConfirmar(null)}
        >
          <p>
            {x.confirmar === "transferir"
              ? `${m.nombre} pasa a ser el dueño y vos quedás como miembro con todos los permisos. Solo ${m.nombre} va a poder devolvértela.`
              : "Pierde el acceso a la PyME. Para volver necesita un código nuevo."}
          </p>
        </ConfirmarEnLinea>
      )}
    </PaginaCelular>
  );
}

function InvitarCelular({ orgId, onVolver }: { orgId: number; onVolver: () => void }) {
  const x = useInvitarMiembro(orgId);
  return (
    <PaginaCelular>
      <BarraArriba titulo="Invitar a alguien" onVolver={onVolver} />
      <div className="cel-pagina__scroll">
        <div className="cel-cuerpo cel-cuerpo--apretado">
          <p className="cel-ficha__sub" style={{ margin: 0 }}>
            Elegí con qué permisos entra. Después los podés cambiar cuando quieras.
          </p>
          <Grupo>
            {PERMISOS.map((p) => (
              <Fila
                key={p}
                titulo={NOMBRE[p]}
                sub={AYUDA_CEL[p]}
                derecha={
                  <Interruptor
                    etiqueta={NOMBRE[p]}
                    activo={x.permisos.includes(p)}
                    onCambiar={() => {
                      x.setPermisos((ps) => alternarPermiso(ps, p));
                      x.setInv(null);
                    }}
                  />
                }
              />
            ))}
          </Grupo>
          {x.error && <p className="fl-error">{x.error}</p>}
          {x.inv && (
            <div className="cel-codigo fl-imprime">
              <strong>{x.inv.codigo}</strong>
              <span>Sirve una vez y vence en 72 h · Entra con: {x.con.length ? x.con.join(", ") : "sin permisos"}</span>
            </div>
          )}
        </div>
      </div>
      <PieFijo>
        {x.inv ? (
          <button type="button" className="fl-btn fl-btn--principal" onClick={x.copiar}>
            {x.copiado ? "¡Copiado!" : "Copiar código"}
          </button>
        ) : (
          <button type="button" className="fl-btn fl-btn--principal" disabled={x.ocupado} onClick={x.generar}>
            {x.ocupado ? "Generando…" : "Generar código"}
          </button>
        )}
      </PieFijo>
    </PaginaCelular>
  );
}

function DatosCelular({ orgId, edita, onGuardado, onVolver }: { orgId: number; edita: boolean; onGuardado: () => Promise<void>; onVolver: () => void }) {
  const [org, setOrg] = useState<Organizacion | null>(null);
  const [draft, setDraft] = useState({ nombre: "", cuit: "", razon_social: "", direccion: "", factura: false });
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    apiPyme
      .organizacion(orgId)
      .then((o) => {
        setOrg(o);
        setDraft({ nombre: o.nombre, cuit: o.cuit ? formatCuit(o.cuit) : "", razon_social: o.razon_social ?? "", direccion: o.direccion ?? "", factura: !!o.factura_a_por_defecto });
      })
      .catch((e) => setError(msg(e, "No se pudieron cargar los datos")));
  }, [orgId]);

  const cuitOk = normalizarCuit(draft.cuit).length === 11;

  async function guardar() {
    setGuardando(true);
    setError(null);
    try {
      setOrg(
        await apiPyme.editarOrganizacion(orgId, {
          nombre: draft.nombre.trim(),
          cuit: normalizarCuit(draft.cuit),
          razon_social: draft.razon_social.trim() || null,
          direccion: draft.direccion.trim() || null,
          factura_a_por_defecto: draft.factura,
        }),
      );
      await onGuardado();
      onVolver();
    } catch (e) {
      setError(msg(e, "No se pudo guardar"));
    } finally {
      setGuardando(false);
    }
  }

  const campos = [
    ["nombre", "Nombre"],
    ["cuit", "CUIT"],
    ["razon_social", "Razón social"],
    ["direccion", "Dirección"],
  ] as const;

  return (
    <PaginaCelular>
      <BarraArriba titulo="Datos de la PyME" onVolver={onVolver} />
      <div className="cel-pagina__scroll">
        <div className="cel-cuerpo">
          {!org ? (
            error ? <Aviso>{error}</Aviso> : <span className="fl-esq" style={{ height: 300, borderRadius: 18 }} />
          ) : edita ? (
            <div className="cel-campos">
              {campos.map(([k, l]) => (
                <label key={k} className="cel-campo">
                  <span>{l}</span>
                  <input value={draft[k]} inputMode={k === "cuit" ? "numeric" : undefined} onChange={(e) => setDraft((d) => ({ ...d, [k]: e.target.value }))} />
                </label>
              ))}
              <div className="cel-campo">
                <span>
                  Factura por defecto <Info>Con qué factura salen los viajes si al asignarlos no elegís otra.</Info>
                </span>
                <Segmentado
                  etiqueta="Factura por defecto"
                  className="cel-seg--alto"
                  activo={draft.factura ? "a" : "sin"}
                  onElegir={(v) => setDraft((d) => ({ ...d, factura: v === "a" }))}
                  items={[
                    { id: "sin", label: "Sin factura A" },
                    { id: "a", label: "Factura A" },
                  ]}
                />
              </div>
              {!cuitOk && <p className="fl-error">El CUIT tiene 11 números.</p>}
              {error && <p className="fl-error">{error}</p>}
            </div>
          ) : (
            <>
              <Grupo pie="Solo el dueño los puede editar.">
                <Dato etiqueta="Nombre">{org.nombre}</Dato>
                <Dato etiqueta="CUIT">{org.cuit ? formatCuit(org.cuit) : "—"}</Dato>
                <Dato etiqueta="Razón social">{org.razon_social || "—"}</Dato>
                <Dato etiqueta="Dirección">{org.direccion || "—"}</Dato>
                <Dato etiqueta="Factura por defecto">{org.factura_a_por_defecto ? "Factura A" : "Sin factura A"}</Dato>
              </Grupo>
            </>
          )}
        </div>
      </div>
      {org && edita && (
        <PieFijo>
          <button type="button" className="fl-btn fl-btn--principal" disabled={guardando || !cuitOk || !draft.nombre.trim()} onClick={guardar}>
            {guardando ? "Guardando…" : "Guardar"}
          </button>
        </PieFijo>
      )}
    </PaginaCelular>
  );
}

function HistorialCelular({ orgId, onVolver }: { orgId: number; onVolver: () => void }) {
  const x = useHistorial(orgId);
  return (
    <PaginaCelular>
      <BarraArriba titulo="Historial de permisos" onVolver={onVolver} />
      <div className="cel-pagina__scroll">
        <div className="cel-cuerpo">
          {x.error && <p className="fl-error">{x.error}</p>}
          {x.items === null ? (
            [0, 1, 2].map((i) => <span key={i} className="fl-esq" style={{ height: 60, borderRadius: 16 }} />)
          ) : x.items.length === 0 ? (
            <p className="cel-nota">Todavía no hubo cambios.</p>
          ) : (
            <Grupo>
              {x.items.map((h) => (
                <Fila key={h.id_historial} titulo={textoHistorial(h)} sub={`${h.actor ? h.actor.nombre : "Fleter"} · ${horaHistorial(h.fecha)}`} />
              ))}
            </Grupo>
          )}
          {x.items && x.items.length < x.total && (
            <button type="button" className="fl-btn fl-btn--secundario fl-btn--ancho" disabled={x.cargando} onClick={x.verMas}>
              {x.cargando ? "Cargando…" : "Ver más"}
            </button>
          )}
        </div>
      </div>
    </PaginaCelular>
  );
}

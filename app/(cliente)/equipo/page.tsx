"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import CodigoInvitacion from "@/components/CodigoInvitacion";
import { useAuth } from "@/hooks/useAuth";
import { useOrganizacion } from "@/hooks/useOrganizacion";
import { apiPyme } from "@/lib/api-pyme";
import { formatCuit } from "@/lib/pyme";
import { fmtDate } from "@/lib/utils";
import type {
  InvitacionCreada,
  InvitacionPendiente,
  Miembro,
  Organizacion,
  TipoInvitacion,
} from "@/lib/types-pyme";
import Aviso from "@/components/Aviso";
import Select from "@/components/Select";

const msg = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

export default function EquipoPage() {
  const router = useRouter();
  const { refreshProfile } = useAuth();
  const { id, esResponsable, loading: cargandoPerfil } = useOrganizacion();

  const [org, setOrg] = useState<Organizacion | null>(null);
  const [miembros, setMiembros] = useState<Miembro[]>([]);
  const [pendientes, setPendientes] = useState<InvitacionPendiente[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  const [editando, setEditando] = useState(false);
  const [draft, setDraft] = useState({ nombre: "", cuit: "", razon_social: "", direccion: "", factura_a: 0 });
  const [guardando, setGuardando] = useState(false);

  const [codigo, setCodigo] = useState<InvitacionCreada | null>(null);
  const [generando, setGenerando] = useState<TipoInvitacion | null>(null);

  const traer = useCallback(
    (orgId: number) => Promise.all([apiPyme.organizacion(orgId), apiPyme.miembros(orgId), apiPyme.invitaciones(orgId)]),
    []
  );

  const aplicar = useCallback(([o, m, i]: Awaited<ReturnType<typeof traer>>) => {
    setOrg(o);
    setMiembros(m);
    setPendientes(i);
    setError(null);
    setCargando(false);
  }, []);

  const cargar = useCallback(async () => {
    if (id == null) return;
    try {
      aplicar(await traer(id));
    } catch (e) {
      setError(msg(e, "No se pudo cargar el equipo"));
      setCargando(false);
    }
  }, [id, traer, aplicar]);

  useEffect(() => {
    if (id == null) return;
    traer(id)
      .then(aplicar)
      .catch((e) => {
        setError(msg(e, "No se pudo cargar el equipo"));
        setCargando(false);
      });
  }, [id, traer, aplicar]);

  /** Ejecuta una acción de escritura y recarga; el error (p. ej. el 409 del último responsable) se muestra tal cual. */
  async function accion(fn: () => Promise<unknown>, ok?: string) {
    setAviso(null);
    setError(null);
    try {
      await fn();
      if (ok) setAviso(ok);
      await cargar();
    } catch (e) {
      setError(msg(e, "No se pudo completar la acción"));
    }
  }

  function empezarEdicion() {
    if (!org) return;
    setDraft({
      nombre: org.nombre,
      cuit: org.cuit,
      razon_social: org.razon_social ?? "",
      direccion: org.direccion ?? "",
      factura_a: org.factura_a_por_defecto ? 1 : 0,
    });
    setEditando(true);
  }

  async function guardar(e: FormEvent) {
    e.preventDefault();
    if (id == null) return;
    setGuardando(true);
    setError(null);
    try {
      const actualizada = await apiPyme.editarOrganizacion(id, {
        nombre: draft.nombre.trim(),
        cuit: draft.cuit,
        razon_social: draft.razon_social.trim() || null,
        direccion: draft.direccion.trim() || null,
        factura_a_por_defecto: draft.factura_a === 1,
      });
      setOrg(actualizada);
      setEditando(false);
      await refreshProfile();
    } catch (err) {
      setError(msg(err, "No se pudo guardar"));
    } finally {
      setGuardando(false);
    }
  }

  async function generar(tipo: TipoInvitacion) {
    if (id == null) return;
    setGenerando(tipo);
    setError(null);
    try {
      setCodigo(await apiPyme.crearInvitacion(id, tipo));
      setPendientes(await apiPyme.invitaciones(id));
    } catch (e) {
      setError(msg(e, "No se pudo generar el código"));
    } finally {
      setGenerando(null);
    }
  }

  async function salir() {
    if (id == null) return;
    if (!window.confirm("¿Salir de la PyME? Vas a perder el acceso hasta que te pasen un código nuevo.")) return;
    try {
      await apiPyme.salir(id);
      await refreshProfile();
      router.replace("/onboarding");
      router.refresh();
    } catch (e) {
      setError(msg(e, "No se pudo salir de la PyME"));
    }
  }

  if (cargandoPerfil || cargando) {
    return (
      <div className="page-wide">
        <div className="card perfil-stack">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 36 }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="page-wide">
      <div className="section-header section-header--top">
        <div>
          <h2>Equipo</h2>
          <p>Tu PyME, sus miembros y los códigos para sumar gente.</p>
        </div>
      </div>

      {error && <Aviso>{error}</Aviso>}
      {aviso && <p className="note mb-18">{aviso}</p>}

      {/* Datos e invitaciones lado a lado; los miembros (tabla) a todo el ancho. */}
      <div className="equipo-grid">
        {org && (
          <div className="card">
            <div className="card-head">
              <p className="metric__label card-section-label">Datos de la PyME</p>
              {esResponsable && !editando && (
                <button type="button" className="btn btn--sm" onClick={empezarEdicion}>
                  Editar
                </button>
              )}
            </div>
            {editando ? (
              <form onSubmit={guardar}>
                <div className="perfil-grid perfil-grid--edit">
                  <div className="field">
                    <label className="metric__label" htmlFor="o-nombre">Nombre</label>
                    <input id="o-nombre" className="input" value={draft.nombre} required onChange={(e) => setDraft((d) => ({ ...d, nombre: e.target.value }))} />
                  </div>
                  <div className="field">
                    <label className="metric__label" htmlFor="o-cuit">CUIT</label>
                    <input id="o-cuit" className="input" inputMode="numeric" value={draft.cuit} required onChange={(e) => setDraft((d) => ({ ...d, cuit: e.target.value }))} />
                  </div>
                  <div className="field">
                    <label className="metric__label" htmlFor="o-rs">Razón social</label>
                    <input id="o-rs" className="input" value={draft.razon_social} onChange={(e) => setDraft((d) => ({ ...d, razon_social: e.target.value }))} />
                  </div>
                  <div className="field">
                    <label className="metric__label" htmlFor="o-dir">Dirección</label>
                    <input id="o-dir" className="input" value={draft.direccion} onChange={(e) => setDraft((d) => ({ ...d, direccion: e.target.value }))} />
                  </div>
                  <div className="field">
                    <label className="metric__label" htmlFor="o-factura">Factura por defecto</label>
                    <Select
                      id="o-factura"
                      value={draft.factura_a}
                      onChange={(n) => setDraft((d) => ({ ...d, factura_a: n }))}
                      opciones={[
                        { value: 0, label: "Sin factura A" },
                        { value: 1, label: "Con factura A", detalle: "+ IVA 21 %" },
                      ]}
                    />
                  </div>
                </div>
                <div className="cluster" style={{ marginTop: 16 }}>
                  <button type="submit" className="btn btn--primary" disabled={guardando}>
                    {guardando ? "Guardando..." : "Guardar cambios"}
                  </button>
                  <button type="button" className="btn btn--ghost" disabled={guardando} onClick={() => setEditando(false)}>
                    Cancelar
                  </button>
                </div>
              </form>
            ) : (
              <div className="perfil-grid">
                <Dato label="Nombre" value={org.nombre} />
                <Dato label="CUIT" value={formatCuit(org.cuit)} />
                <Dato label="Razón social" value={org.razon_social} />
                <Dato label="Dirección" value={org.direccion} />
                <Dato label="Factura por defecto" value={org.factura_a_por_defecto ? "Con factura A" : "Sin factura A"} />
              </div>
            )}
            {org.estado === "SUSPENDIDA" && (
              <Aviso tipo="warn">
                La PyME está suspendida: no se pueden crear ni editar viajes.
              </Aviso>
            )}
          </div>
        )}

        <div className="card">
          <p className="metric__label card-section-label">Invitaciones</p>
          <p className="note mb-18">
            Cada código sirve una sola vez, vence a las 72 horas y se muestra únicamente al generarlo.
          </p>
          <div className="cluster" style={{ marginBottom: 16 }}>
            <button type="button" className="btn btn--primary" disabled={generando !== null} onClick={() => generar("CHOFER")}>
              {generando === "CHOFER" ? "Generando..." : "Código para un chofer"}
            </button>
            {esResponsable && (
              <button type="button" className="btn" disabled={generando !== null} onClick={() => generar("MIEMBRO")}>
                {generando === "MIEMBRO" ? "Generando..." : "Código para un miembro"}
              </button>
            )}
          </div>

          {codigo && <div style={{ marginBottom: 16 }}><CodigoInvitacion invitacion={codigo} onCerrar={() => setCodigo(null)} /></div>}

          {pendientes.length === 0 ? (
            <p className="empty empty--sm">No hay invitaciones pendientes.</p>
          ) : (
            <div className="admin-table">
              {pendientes.map((p) => (
                <div key={p.id_invitacion} className="admin-table__row" style={{ gridTemplateColumns: "0.8fr 1.4fr 1fr 0.8fr" }}>
                  <span className="admin-table__strong">{p.tipo === "CHOFER" ? "Chofer" : "Miembro"}</span>
                  <span className="admin-table__muted">Creada por {p.creada_por.nombre} {p.creada_por.apellido}</span>
                  <span className="admin-table__muted">Vence {fmtDate(p.fecha_vencimiento)}</span>
                  <span className="cluster cluster--end">
                    {(esResponsable || p.tipo === "CHOFER") && (
                      <button
                        type="button"
                        className="btn btn--sm btn--danger"
                        onClick={() => accion(() => apiPyme.revocarInvitacion(id!, p.id_invitacion), "Invitación revocada")}
                      >
                        Revocar
                      </button>
                    )}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="card equipo-grid__ancho">
          <p className="metric__label card-section-label">Miembros</p>
          <div className="admin-table">
            <div className="admin-table__row admin-table__row--head" style={{ gridTemplateColumns: "1.4fr 1.6fr 0.9fr 1.4fr" }}>
              <span>Nombre</span>
              <span>Email</span>
              <span>Rol</span>
              <span />
            </div>
            {miembros.map((m) => (
              <div key={m.id_usuario} className="admin-table__row" style={{ gridTemplateColumns: "1.4fr 1.6fr 0.9fr 1.4fr" }}>
                <span className="admin-table__strong">{m.nombre} {m.apellido}</span>
                <span className="admin-table__muted">{m.email}</span>
                <span>{m.rol === "RESPONSABLE" ? "Responsable" : "Miembro"}</span>
                <span className="cluster cluster--end">
                  {esResponsable && (
                    <>
                      <button
                        type="button"
                        className="btn btn--sm"
                        onClick={() =>
                          accion(() => apiPyme.cambiarRol(id!, m.id_usuario, m.rol === "RESPONSABLE" ? "MIEMBRO" : "RESPONSABLE"))
                        }
                      >
                        {m.rol === "RESPONSABLE" ? "Degradar" : "Promover"}
                      </button>
                      <button
                        type="button"
                        className="btn btn--sm btn--danger"
                        onClick={() => {
                          if (window.confirm(`¿Eliminar a ${m.nombre} ${m.apellido} de la PyME?`)) {
                            void accion(() => apiPyme.eliminarMiembro(id!, m.id_usuario), "Miembro eliminado");
                          }
                        }}
                      >
                        Eliminar
                      </button>
                    </>
                  )}
                </span>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 16 }}>
            <button type="button" className="btn btn--sm btn--danger" onClick={salir}>
              Salir de la PyME
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}

function Dato({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="perfil-row">
      <p className="perfil-row__label">{label}</p>
      <p className={`perfil-row__value${value ? "" : " perfil-row__value--empty"}`}>{value || "—"}</p>
    </div>
  );
}

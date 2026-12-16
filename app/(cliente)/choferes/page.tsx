"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import Aviso from "@/components/Aviso";
import Capsula from "@/components/ui/Capsula";
import ConfirmarEnLinea from "@/components/ui/ConfirmarEnLinea";
import Info from "@/components/ui/Info";
import Recibo, { Corte } from "@/components/ui/Recibo";
import { iniciales } from "@/components/asignar/Pasos";
import { useOrganizacion } from "@/hooks/useOrganizacion";
import { useCelular } from "@/hooks/useCelular";
import { AccionArriba, BarraArriba, PaginaCelular } from "@/components/celular/Barras";
import { Avatar, Dato, Fila, Grupo } from "@/components/celular/Lista";
import { Chip, Chips } from "@/components/celular/Segmentado";
import Hoja from "@/components/celular/Hoja";
import { apiPyme } from "@/lib/api-pyme";
import { esStatus } from "@/lib/api";
import { etiquetaTipoVehiculo } from "@/lib/vehiculos";
import type { Chofer, InvitacionCreada, VistaDesvinculacion } from "@/lib/types-pyme";

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const fechaLarga = (iso: string) => {
  const d = new Date(iso);
  return `el ${d.getDate()} ${MESES[d.getMonth()]} ${d.getFullYear()}`;
};
const vehiculos = (n: number) => `${n} ${n === 1 ? "vehículo" : "vehículos"}`;
/** "AB123CD" → "AB 123 CD"; las patentes viejas ("ABC123") → "ABC 123". */
const patente = (p: string) => {
  const s = p.replace(/\s+/g, "").toUpperCase();
  if (/^[A-Z]{2}\d{3}[A-Z]{2}$/.test(s)) return `${s.slice(0, 2)} ${s.slice(2, 5)} ${s.slice(5)}`;
  if (/^[A-Z]{3}\d{3}$/.test(s)) return `${s.slice(0, 3)} ${s.slice(3)}`;
  return p;
};

/** Choferes vinculados a la PyME: lista a la izquierda, ficha en un recibo a la derecha. */
export default function ChoferesPage() {
  const { id, loading, puede } = useOrganizacion();
  const verViajes = puede("VER_VIAJES");
  const gestiona = puede("CHOFERES");
  const lee = gestiona || puede("GESTIONAR_VIAJES");

  const [choferes, setChoferes] = useState<Chofer[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Choferes con un viaje en curso (sólo con VER_VIAJES). */
  const [enViaje, setEnViaje] = useState<Set<number>>(new Set());
  const [filtro, setFiltro] = useState("todos");
  const [elegido, setElegido] = useState<number | null>(null);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);

  const [version, setVersion] = useState(0);
  const cargar = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    if (id == null || !lee) return;
    let vivo = true;
    apiPyme
      .choferes(id)
      .then((cs) => {
        if (!vivo) return;
        setChoferes(cs);
        setElegido((e) => (e != null && cs.some((c) => c.id_conductor === e) ? e : (cs[0]?.id_conductor ?? null)));
      })
      .catch((e) => vivo && setError(e instanceof Error ? e.message : "No se pudieron cargar los choferes"));
    return () => {
      vivo = false;
    };
  }, [id, lee, version]);

  useEffect(() => {
    if (id == null || !verViajes) return;
    apiPyme
      .viajes(id, { grupo: "en_curso" })
      .then((vs) => setEnViaje(new Set(vs.map((v) => v.id_conductor).filter((x): x is number => x != null))))
      .catch(() => {});
  }, [id, verViajes]);

  /** Filtro por los `tipo_vehiculo` que hay: el back no clasifica en livianos / medianos / pesados. */
  const tipos = useMemo(() => {
    const cuenta = new Map<string, number>();
    for (const c of choferes ?? []) for (const t of new Set(c.vehiculos.map((v) => v.tipo_vehiculo))) cuenta.set(t, (cuenta.get(t) ?? 0) + 1);
    return [...cuenta.entries()].sort((a, b) => b[1] - a[1]);
  }, [choferes]);
  const visibles = (choferes ?? []).filter((c) => filtro === "todos" || c.vehiculos.some((v) => v.tipo_vehiculo === filtro));
  const chofer = choferes?.find((c) => c.id_conductor === elegido) ?? null;
  const celular = useCelular();

  if (celular) {
    return (
      <ChoferesCelular
        orgId={id}
        cargando={loading || (lee && choferes === null && !error)}
        lee={lee}
        gestiona={gestiona}
        verViajes={verViajes}
        choferes={choferes ?? []}
        error={error}
        aviso={aviso}
        onCerrarAviso={() => setAviso(null)}
        enViaje={enViaje}
        tipos={tipos}
        filtro={filtro}
        onFiltro={setFiltro}
        onDesvinculado={(texto) => {
          setAviso({ tipo: "ok", texto });
          cargar();
        }}
      />
    );
  }

  if (!loading && !lee) {
    return (
      <div className="fl fl-pantalla">
        <div className="fl-pagina">
          <div className="fl-sin-permiso">
            <h1 className="fl-titulo">Choferes</h1>
            <p className="fl-sub">No tenés permiso para ver los choferes. Pedíselo al dueño de la PyME desde Equipo.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fl fl-pantalla">
      <div className="fl-pagina ch">
        <header className="ch__cabeza">
          <div>
            <h1 className="fl-titulo">Choferes</h1>
            <p className="fl-sub ch__bajada">Los choferes vinculados a tu PyME y los vehículos de cada uno.</p>
          </div>
          {gestiona && id != null && <Invitar orgId={id} />}
        </header>

        {error && <Aviso>{error}</Aviso>}
        {aviso && (
          <Aviso tipo={aviso.tipo} onCerrar={() => setAviso(null)}>
            {aviso.texto}
          </Aviso>
        )}
        {!gestiona && lee && <p className="fl-sub ch__lectura">Podés ver los choferes; para invitar o desvincular hace falta el permiso Choferes.</p>}

        {choferes === null && !error ? (
          <div className="ch__grilla">
            <div className="ch__lista">
              {[0, 1, 2].map((i) => (
                <span key={i} className="fl-esq" style={{ height: 70, borderRadius: 16 }} />
              ))}
            </div>
            <span className="fl-esq" style={{ height: 420, borderRadius: 20 }} />
          </div>
        ) : choferes && choferes.length === 0 ? (
          <div className="ch__vacio fl-tarjeta">
            <h2>Todavía no tenés choferes</h2>
            <p className="fl-sub">Invitá al primero con un código: lo canjea en la app de Fleter y queda vinculado con sus vehículos.</p>
          </div>
        ) : (
          choferes && (
            <div className="ch__grilla">
              <div className="ch__izq">
                {tipos.length > 1 && (
                  <Capsula
                    etiqueta="Filtrar por vehículo"
                    rol="radiogroup"
                    activo={filtro}
                    onElegir={setFiltro}
                    items={[
                      { id: "todos", label: "Todos", extra: <span className="ch__n">{choferes.length}</span> },
                      ...tipos.map(([t, n]) => ({ id: t, label: etiquetaTipoVehiculo(t), extra: <span className="ch__n">{n}</span> })),
                    ]}
                    className="ch__filtro"
                  />
                )}
                <div className="ch__lista" role="listbox" aria-label="Choferes">
                  {visibles.map((c) => {
                    const on = c.id_conductor === elegido;
                    const viaja = enViaje.has(c.id_conductor);
                    return (
                      <button key={c.id_conductor} type="button" role="option" aria-selected={on} className={`ch-fila${on ? " is-on" : ""}`} onClick={() => setElegido(c.id_conductor)}>
                        <span className="ch-av">{iniciales(c.nombre, c.apellido)}</span>
                        <span className="ch-fila__txt">
                          <strong>
                            {c.nombre} {c.apellido}
                          </strong>
                          {verViajes && (
                            <span className="ch-estado">
                              <span className={`ch-estado__punto${viaja ? " is-viaje" : ""}`} />
                              {viaja ? "En viaje ahora" : "Libre"}
                            </span>
                          )}
                        </span>
                        <span className="ch-fila__n">{vehiculos(c.vehiculos.length)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {chofer && id != null && (
                <Ficha
                  key={chofer.id_conductor}
                  orgId={id}
                  chofer={chofer}
                  enViaje={verViajes ? enViaje.has(chofer.id_conductor) : null}
                  gestiona={gestiona}
                  onDesvinculado={(texto) => {
                    setAviso({ tipo: "ok", texto });
                    cargar();
                  }}
                />
              )}
            </div>
          )
        )}
      </div>
    </div>
  );
}

function Ficha({
  orgId,
  chofer: c,
  enViaje,
  gestiona,
  onDesvinculado,
}: {
  orgId: number;
  chofer: Chofer;
  /** `null` = sin VER_VIAJES: no se muestra. */
  enViaje: boolean | null;
  gestiona: boolean;
  onDesvinculado: (texto: string) => void;
}) {
  const { vista, confirmando, setConfirmando, ocupado, error, desvincular, enCurso, cancela, borra } = useDesvincular(
    orgId,
    c,
    gestiona,
    onDesvinculado,
  );

  return (
    <Recibo className="ch-ficha fl-entra" cuerpo="ch-ficha__cuerpo">
      <div className="ch-ficha__cabeza">
        <span className="ch-av ch-av--grande">{iniciales(c.nombre, c.apellido)}</span>
        <div>
          <h2 className="ch-ficha__nombre">
            {c.nombre} {c.apellido}
          </h2>
          {enViaje !== null && (
            <span className="ch-estado">
              <span className={`ch-estado__punto${enViaje ? " is-viaje" : ""}`} />
              {enViaje ? "En viaje ahora" : "Libre"}
            </span>
          )}
        </div>
      </div>
      <Corte />
      <div className="ch-ficha__datos">
        <div>
          <span className="fl-etiqueta">Teléfono</span>
          <strong>{c.telefono || "—"}</strong>
        </div>
        <div>
          <span className="fl-etiqueta">Vinculado</span>
          <strong>{fechaLarga(c.fecha_alta)}</strong>
        </div>
      </div>
      <Corte />
      <div className="ch-ficha__vehs">
        <div className="ch-ficha__vehs-cabeza">
          <span className="fl-etiqueta">Sus vehículos</span>
          <span className="ch-ficha__n">{vehiculos(c.vehiculos.length)}</span>
        </div>
        {c.vehiculos.length === 0 ? (
          <p className="fl-sub">Todavía no cargó un vehículo: no se le pueden asignar viajes.</p>
        ) : (
          c.vehiculos.map((v) => (
            <div key={v.id_vehiculo} className="ch-veh">
              <span className="fl-patente">{patente(v.patente)}</span>
              <span className="ch-veh__txt">
                <strong>
                  {v.marca} {v.modelo} {v.anio}
                </strong>
                <small>{v.color}</small>
              </span>
              <span className="fl-insignia">{etiquetaTipoVehiculo(v.tipo_vehiculo)}</span>
            </div>
          ))
        )}
      </div>
      {gestiona && (
        <>
          <Corte />
          {confirmando ? (
            <ConfirmarEnLinea
              titulo={`¿Desvincular a ${c.nombre}?`}
              confirmar="Sí, desvincular"
              ocupado={ocupado}
              onConfirmar={desvincular}
              onCancelar={() => setConfirmando(false)}
            >
              {cancela || borra
                ? `Sus viajes con tu PyME quedan cancelados: ${cancela} ${cancela === 1 ? "viaje" : "viajes"}${borra ? ` y ${borra} ${borra === 1 ? "serie" : "series"}` : ""}.`
                : "No tiene viajes pendientes con tu PyME."}
            </ConfirmarEnLinea>
          ) : (
            <div className="ch-ficha__pie">
              {error && <p className="fl-error">{error}</p>}
              <span className="ch-ficha__des">
                <button type="button" className="fl-btn fl-btn--peligro-borde fl-btn--chico" disabled={enCurso != null || !vista} onClick={() => setConfirmando(true)}>
                  Desvincular
                </button>
                {/* Fuera del botón: uno deshabilitado no recibe el mouse. */}
                {enCurso != null && <Info>Tiene un viaje en curso (VJ-{enCurso}). Cuando termine lo vas a poder desvincular.</Info>}
              </span>
            </div>
          )}
        </>
      )}
    </Recibo>
  );
}

/** "+ Invitar un chofer": crea un código de un solo uso (vence en 72 h) y lo muestra una vez. */
function Invitar({ orgId }: { orgId: number }) {
  const [abierto, setAbierto] = useState(false);
  const [inv, setInv] = useState<InvitacionCreada | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  async function abrir() {
    setAbierto(true);
    setInv(null);
    setError(null);
    setCopiado(false);
    try {
      setInv(await apiPyme.crearInvitacion(orgId, "CHOFER"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo crear el código");
    }
  }

  useEffect(() => {
    if (!abierto) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [abierto]);

  return (
    <>
      <button type="button" className="fl-btn fl-btn--principal" onClick={abrir}>
        + Invitar un chofer
      </button>
      {abierto && (
        <div className="ch-modal" onClick={() => setAbierto(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="ch-inv-titulo" onClick={(e) => e.stopPropagation()}>
            <Recibo className="ch-inv fl-imprime" cuerpo="ch-inv__cuerpo">
              <div className="ch-inv__cabeza">
                <h2 id="ch-inv-titulo">Invitar un chofer</h2>
                <button type="button" className="ch-inv__cerrar" aria-label="Cerrar" onClick={() => setAbierto(false)}>
                  <X size={16} />
                </button>
              </div>
              <p className="fl-sub">Pasale este código. Lo canjea en la app de Fleter y queda vinculado a tu PyME con sus vehículos.</p>
              <Corte />
              {error ? (
                <p className="fl-error">{error}</p>
              ) : !inv ? (
                <span className="fl-esq" style={{ height: 48 }} />
              ) : (
                <div className="ch-inv__codigo">
                  <strong>{inv.codigo}</strong>
                  <button
                    type="button"
                    className="fl-btn fl-btn--principal"
                    onClick={() => {
                      void navigator.clipboard?.writeText(inv.codigo);
                      setCopiado(true);
                    }}
                  >
                    {copiado ? "¡Copiado!" : "Copiar código"}
                  </button>
                </div>
              )}
              <p className="ch-inv__nota">Sirve una sola vez y vence en 72 h. No lo vas a poder ver de nuevo.</p>
            </Recibo>
          </div>
        </div>
      )}
    </>
  );
}

/** Vista previa y desvinculación de un chofer (compu y celu). */
function useDesvincular(orgId: number, c: Chofer, gestiona: boolean, onDesvinculado: (texto: string) => void) {
  const [vista, setVista] = useState<VistaDesvinculacion | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // La vista previa decide si se puede desvincular (con un viaje en curso, el back da 409).
  useEffect(() => {
    if (!gestiona) return;
    let vivo = true;
    apiPyme
      .vistaDesvinculacion(orgId, c.id_conductor)
      .then((v) => vivo && setVista(v))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [orgId, c.id_conductor, gestiona]);

  async function desvincular() {
    setOcupado(true);
    setError(null);
    try {
      const r = await apiPyme.desvincularChofer(orgId, c.id_conductor);
      const n = r.viajes_cancelados.length;
      const s = r.series_borradas?.length ?? 0;
      onDesvinculado(
        `Desvinculaste a ${c.nombre} ${c.apellido}.${n ? ` Se cancelaron ${n} ${n === 1 ? "viaje" : "viajes"}.` : ""}${s ? ` Se borraron ${s} ${s === 1 ? "serie" : "series"}.` : ""}`
      );
    } catch (e) {
      setError(
        esStatus(e, 409)
          ? "Tiene un viaje en curso: esperá a que termine para desvincularlo."
          : e instanceof Error
            ? e.message
            : "No se pudo desvincular"
      );
      setConfirmando(false);
    } finally {
      setOcupado(false);
    }
  }

  return {
    vista,
    confirmando,
    setConfirmando,
    ocupado,
    error,
    desvincular,
    enCurso: vista?.en_curso ?? null,
    cancela: vista?.viajes_a_cancelar.length ?? 0,
    borra: vista?.series_a_borrar.length ?? 0,
  };
}

/** Código de invitación de chofer: se crea al abrir, sirve una vez y vence en 72 h. */
function useInvitacionChofer(orgId: number | null) {
  const [abierto, setAbierto] = useState(false);
  const [inv, setInv] = useState<InvitacionCreada | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  async function abrir() {
    if (orgId == null) return;
    setAbierto(true);
    setInv(null);
    setError(null);
    setCopiado(false);
    try {
      setInv(await apiPyme.crearInvitacion(orgId, "CHOFER"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo crear el código");
    }
  }
  function copiar() {
    if (!inv) return;
    void navigator.clipboard?.writeText(inv.codigo);
    setCopiado(true);
  }
  return { abierto, cerrar: () => setAbierto(false), abrir, inv, error, copiado, copiar };
}

/** "Se cancelan los 3 viajes que tiene pendientes con tu PyME y se borra 1 serie. …" */
function textoDesvincular(cancela: number, borra: number) {
  const partes: string[] = [];
  if (cancela === 1) partes.push("se cancela el viaje que tiene pendiente con tu PyME");
  else if (cancela > 1) partes.push(`se cancelan los ${cancela} viajes que tiene pendientes con tu PyME`);
  if (borra === 1) partes.push("se borra 1 serie");
  else if (borra > 1) partes.push(`se borran ${borra} series`);
  const lo = partes.length ? partes.join(" y ") : "no tiene viajes pendientes con tu PyME";
  return `${lo[0].toUpperCase()}${lo.slice(1)}. Deja de ver tu PyME en la app.`;
}

/** Los tipos de vehículo de un chofer, sin repetir ("Utilitario, Furgón"). */
const tiposDe = (c: Chofer) => [...new Set(c.vehiculos.map((v) => etiquetaTipoVehiculo(v.tipo_vehiculo)))].join(", ");

/**
 * Choferes en el celu: lista con filtro por tipo de vehículo; al tocar uno se abre su ficha (datos,
 * vehículos y «Desvincular», que pide confirmación en una hoja). «+ Invitar» abre una hoja con el código.
 */
function ChoferesCelular({
  orgId,
  cargando,
  lee,
  gestiona,
  verViajes,
  choferes,
  error,
  aviso,
  onCerrarAviso,
  enViaje,
  tipos,
  filtro,
  onFiltro,
  onDesvinculado,
}: {
  orgId: number | null;
  cargando: boolean;
  lee: boolean;
  gestiona: boolean;
  verViajes: boolean;
  choferes: Chofer[];
  error: string | null;
  aviso: { tipo: "ok" | "error"; texto: string } | null;
  onCerrarAviso: () => void;
  enViaje: Set<number>;
  tipos: [string, number][];
  filtro: string;
  onFiltro: (f: string) => void;
  onDesvinculado: (texto: string) => void;
}) {
  const [ficha, setFicha] = useState<number | null>(null);
  const invitar = useInvitacionChofer(orgId);
  const visibles = choferes.filter((c) => filtro === "todos" || c.vehiculos.some((v) => v.tipo_vehiculo === filtro));
  const elegido = choferes.find((c) => c.id_conductor === ficha) ?? null;

  return (
    <div className="fl fl-pantalla cel-pantalla">
      <BarraArriba
        titulo="Choferes"
        volver="/mas"
        accion={gestiona && orgId != null ? <AccionArriba onClick={invitar.abrir}>+ Invitar</AccionArriba> : undefined}
      />
      <div className="cel-cuerpo cel-cuerpo--apretado">
        {error && <Aviso>{error}</Aviso>}
        {aviso && (
          <Aviso tipo={aviso.tipo} onCerrar={onCerrarAviso}>
            {aviso.texto}
          </Aviso>
        )}
        {!lee ? (
          <p className="cel-nota">No tenés permiso para ver los choferes. Pedíselo al dueño de la PyME desde Equipo.</p>
        ) : cargando ? (
          [0, 1, 2].map((i) => <span key={i} className="fl-esq" style={{ height: 70, borderRadius: 16 }} />)
        ) : choferes.length === 0 ? (
          <p className="cel-nota">
            Todavía no tenés choferes. Invitá al primero con un código: lo canjea en la app de Fleter y queda vinculado con sus
            vehículos.
          </p>
        ) : (
          <>
            {tipos.length > 1 && (
              <Chips deslizan>
                <Chip activo={filtro === "todos"} onClick={() => onFiltro("todos")}>
                  Todos {choferes.length}
                </Chip>
                {tipos.map(([t, n]) => (
                  <Chip key={t} activo={filtro === t} onClick={() => onFiltro(t)}>
                    {etiquetaTipoVehiculo(t)} {n}
                  </Chip>
                ))}
              </Chips>
            )}
            <Grupo pie={!gestiona ? "Podés ver los choferes; para invitar o desvincular hace falta el permiso Choferes." : undefined}>
              {visibles.map((c) => {
                const viaja = enViaje.has(c.id_conductor);
                return (
                  <Fila
                    key={c.id_conductor}
                    onClick={() => setFicha(c.id_conductor)}
                    icono={<Avatar nombre={`${c.nombre} ${c.apellido}`} />}
                    titulo={`${c.nombre} ${c.apellido}`}
                    sub={`${vehiculos(c.vehiculos.length)}${c.vehiculos.length ? ` · ${tiposDe(c)}` : ""}`}
                    derecha={
                      verViajes ? (
                        <span className={`cel-insignia ${viaja ? "cel-insignia--naranja" : "cel-insignia--ok"}`}>{viaja ? "En viaje" : "Libre"}</span>
                      ) : undefined
                    }
                  />
                );
              })}
            </Grupo>
          </>
        )}
      </div>

      {elegido && orgId != null && (
        <FichaCelular
          orgId={orgId}
          chofer={elegido}
          enViaje={verViajes ? enViaje.has(elegido.id_conductor) : null}
          gestiona={gestiona}
          onVolver={() => setFicha(null)}
          onDesvinculado={(t) => {
            setFicha(null);
            onDesvinculado(t);
          }}
        />
      )}

      <Hoja
        abierta={invitar.abierto}
        onCerrar={invitar.cerrar}
        titulo="Invitá a un chofer"
        acciones={
          <>
            <button type="button" className="fl-btn fl-btn--principal fl-btn--grande fl-btn--ancho" onClick={invitar.copiar} disabled={!invitar.inv}>
              {invitar.copiado ? "¡Copiado!" : "Copiar código"}
            </button>
            <button type="button" className="fl-btn fl-btn--secundario fl-btn--grande fl-btn--ancho" onClick={invitar.cerrar}>
              Listo
            </button>
          </>
        }
      >
        <p>Pasale este código. Lo canjea en la app de Fleter, en «Mis PyMEs».</p>
        {invitar.error ? (
          <p className="fl-error">{invitar.error}</p>
        ) : (
          <div className="cel-codigo">
            {invitar.inv ? <strong>{invitar.inv.codigo}</strong> : <span className="fl-esq" style={{ height: 36, width: 220 }} />}
            <span>Sirve una vez y vence en 72 h</span>
          </div>
        )}
      </Hoja>
    </div>
  );
}

function FichaCelular({
  orgId,
  chofer: c,
  enViaje,
  gestiona,
  onVolver,
  onDesvinculado,
}: {
  orgId: number;
  chofer: Chofer;
  enViaje: boolean | null;
  gestiona: boolean;
  onVolver: () => void;
  onDesvinculado: (texto: string) => void;
}) {
  const d = useDesvincular(orgId, c, gestiona, onDesvinculado);
  const nombre = `${c.nombre} ${c.apellido}`;
  const fecha = (() => {
    const f = new Date(c.fecha_alta);
    return `${f.getDate()} ${MESES[f.getMonth()]} ${f.getFullYear()}`;
  })();

  return (
    <PaginaCelular>
      <BarraArriba titulo={nombre} onVolver={onVolver} />
      <div className="cel-pagina__scroll">
        <div className="cel-cuerpo">
          <div className="cel-ficha">
            <Avatar nombre={nombre} grande />
            <h2 className="fl-titulo cel-ficha__nombre">{nombre}</h2>
            {enViaje !== null && (
              <span className={`cel-insignia ${enViaje ? "cel-insignia--naranja" : "cel-insignia--ok"}`}>{enViaje ? "En viaje" : "Libre"}</span>
            )}
          </div>

          <Grupo titulo="Datos">
            <Dato etiqueta="Teléfono">{c.telefono || "—"}</Dato>
            <Dato etiqueta="Vinculado desde">{fecha}</Dato>
          </Grupo>

          <Grupo titulo={`Vehículos (${c.vehiculos.length})`}>
            {c.vehiculos.length === 0 ? (
              <Fila titulo="Todavía no cargó un vehículo" sub="No se le pueden asignar viajes." />
            ) : (
              c.vehiculos.map((v) => (
                <Fila
                  key={v.id_vehiculo}
                  icono={<span className="fl-patente">{patente(v.patente)}</span>}
                  titulo={`${v.marca} ${v.modelo} ${v.anio}`}
                  sub={`${etiquetaTipoVehiculo(v.tipo_vehiculo)}${v.color ? ` · ${v.color}` : ""}`}
                />
              ))
            )}
          </Grupo>

          {gestiona && (
            <>
              {d.error && <p className="fl-error">{d.error}</p>}
              <button
                type="button"
                className="cel-peligro"
                aria-disabled={d.enCurso != null || !d.vista}
                onClick={() => d.enCurso == null && d.vista && d.setConfirmando(true)}
              >
                <strong>Desvincular a {c.nombre}</strong>
                <span>
                  {d.enCurso != null
                    ? `Tiene un viaje en curso (VJ-${d.enCurso}). Cuando termine lo vas a poder desvincular.`
                    : "Se cancelan sus viajes pendientes con tu PyME y se borran sus series."}
                </span>
              </button>
            </>
          )}
        </div>
      </div>
      {d.confirmando && (
        <ConfirmarEnLinea
          titulo={`¿Desvincular a ${c.nombre}?`}
          confirmar="Desvincular"
          ocupado={d.ocupado}
          onConfirmar={d.desvincular}
          onCancelar={() => d.setConfirmando(false)}
        >
          <p>{textoDesvincular(d.cancela, d.borra)}
          </p>
        </ConfirmarEnLinea>
      )}
    </PaginaCelular>
  );
}

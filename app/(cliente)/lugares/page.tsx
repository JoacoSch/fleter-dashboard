"use client";

import { useCallback, useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import AddressInput from "@/components/AddressInput";
import { useOrganizacion } from "@/hooks/useOrganizacion";
import { apiPyme } from "@/lib/api-pyme";
import type { AccesoParada, Lugar, LugarNuevo } from "@/lib/types-pyme";
import { ACCESO_LABEL } from "@/lib/precio-v2";
import Aviso from "@/components/Aviso";
import Select from "@/components/Select";

interface Borrador {
  /** `null` = lugar nuevo. */
  id_lugar: number | null;
  nombre: string;
  direccion: string;
  lat: number | null;
  lng: number | null;
  /** Precio v2: se copia a la parada cuando se usa el lugar sin indicar el acceso. */
  acceso: AccesoParada | "";
  pisos: string;
}

const vacio: Borrador = { id_lugar: null, nombre: "", direccion: "", lat: null, lng: null, acceso: "", pisos: "" };
const ACCESOS: AccesoParada[] = ["PLANTA_BAJA", "ESCALERA", "ASCENSOR"];
const conPisos = (a: Borrador["acceso"]) => a === "ESCALERA" || a === "ASCENSOR";

/**
 * Lugares guardados de la PyME (Paso 4): direcciones frecuentes con nombre, para usarlas como
 * parada. Editar o borrar un lugar no cambia los viajes ni las series que ya lo usaron.
 */
export default function LugaresPage() {
  const { id, loading: cargandoPerfil } = useOrganizacion();
  const [lugares, setLugares] = useState<Lugar[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [borrador, setBorrador] = useState<Borrador | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    if (id == null) return;
    try {
      setLugares(await apiPyme.lugares(id));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudieron cargar los lugares");
    }
  }, [id]);

  useEffect(() => {
    if (id == null) return;
    apiPyme
      .lugares(id)
      .then(setLugares)
      .catch((e) => setError(e instanceof Error ? e.message : "No se pudieron cargar los lugares"));
  }, [id]);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (id == null || !borrador) return;
    setFormError(null);
    const nombre = borrador.nombre.trim();
    if (!nombre) return setFormError("Poné un nombre para reconocerlo (por ejemplo, «Depósito Pilar»).");
    if (borrador.lat == null || borrador.lng == null) {
      return setFormError("Seleccioná la dirección desde el menú de sugerencias para confirmar la ubicación.");
    }
    const datos: LugarNuevo = { nombre, direccion: borrador.direccion.trim(), lat: borrador.lat, lng: borrador.lng };
    if (borrador.acceso) {
      datos.acceso_por_defecto = borrador.acceso;
      if (conPisos(borrador.acceso)) {
        const n = Number(borrador.pisos.trim());
        if (!borrador.pisos.trim() || !Number.isInteger(n) || n < 0 || n > 60) {
          return setFormError("Con escalera o ascensor, indicá los pisos (0 a 60).");
        }
        datos.pisos_por_defecto = n;
      } else {
        datos.pisos_por_defecto = null;
      }
    }
    setGuardando(true);
    try {
      if (borrador.id_lugar == null) await apiPyme.crearLugar(id, datos);
      else await apiPyme.editarLugar(id, borrador.id_lugar, datos);
      setAviso(borrador.id_lugar == null ? `Guardamos «${nombre}».` : `Actualizamos «${nombre}». Los viajes ya creados no cambian.`);
      setBorrador(null);
      await cargar();
    } catch (err) {
      setFormError(
        (err as { status?: number })?.status === 409
          ? "El lugar cambió mientras lo editabas. Recargamos la lista: probá de nuevo."
          : err instanceof Error
            ? err.message
            : "No se pudo guardar el lugar"
      );
      if ((err as { status?: number })?.status === 409) await cargar();
    } finally {
      setGuardando(false);
    }
  }

  async function borrar(l: Lugar) {
    if (id == null) return;
    if (!window.confirm(`¿Borrar «${l.nombre}»? Los viajes y series que ya lo usan no cambian.`)) return;
    setAviso(null);
    try {
      await apiPyme.borrarLugar(id, l.id_lugar);
      setAviso(`Borramos «${l.nombre}».`);
      await cargar();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo borrar el lugar");
    }
  }

  const formulario = borrador && (
    <form className="card stack" onSubmit={guardar} style={{ maxWidth: 560 }}>
      <p className="card-title">{borrador.id_lugar == null ? "Nuevo lugar" : "Editar lugar"}</p>
      <div>
        <label className="metric__label" htmlFor="lugar-nombre">Nombre</label>
        <input
          id="lugar-nombre"
          className="input"
          maxLength={80}
          value={borrador.nombre}
          onChange={(e) => setBorrador({ ...borrador, nombre: e.target.value })}
          placeholder="Depósito Pilar"
          style={{ width: "100%" }}
        />
        <p className="note" style={{ marginTop: 6 }}>Sólo lo ve tu PyME. El chofer ve la dirección.</p>
      </div>
      <div>
        <label className="metric__label">Dirección</label>
        <AddressInput
          placeholder="Calle y número"
          value={borrador.direccion}
          onChange={(text) => setBorrador({ ...borrador, direccion: text, lat: null, lng: null })}
          onSelect={({ address, lat, lng }) => setBorrador({ ...borrador, direccion: address, lat, lng })}
          onClear={() => setBorrador({ ...borrador, lat: null, lng: null })}
        />
      </div>
      <div className="form-row">
        <div>
          <label className="metric__label" htmlFor="lugar-acceso">Acceso</label>
          <Select
            id="lugar-acceso"
            value={borrador.acceso}
            placeholder="Sin indicar"
            onChange={(a) => setBorrador({ ...borrador, acceso: a, pisos: conPisos(a) ? borrador.pisos : "" })}
            opciones={ACCESOS.map((a) => ({ value: a, label: ACCESO_LABEL[a] }))}
          />
        </div>
        {conPisos(borrador.acceso) && (
          <div>
            <label className="metric__label" htmlFor="lugar-pisos">Pisos</label>
            <input
              id="lugar-pisos"
              className="input"
              inputMode="numeric"
              value={borrador.pisos}
              onChange={(e) => setBorrador({ ...borrador, pisos: e.target.value })}
            />
          </div>
        )}
      </div>
      <p className="note" style={{ marginTop: -6 }}>Se usa en cada viaje que pase por acá, salvo que indiques otro. La escalera suma al precio.</p>
      {formError && <Aviso>{formError}</Aviso>}
      <div className="cluster">
        <button type="submit" className="btn btn--primary" disabled={guardando}>
          {guardando ? "Guardando..." : "Guardar"}
        </button>
        <button type="button" className="btn btn--ghost" onClick={() => { setBorrador(null); setFormError(null); }}>
          Cancelar
        </button>
      </div>
    </form>
  );

  return (
    <div className="page-wide">
      <div className="section-header section-header--top">
        <div>
          <h2>Lugares guardados</h2>
          <p>Direcciones que usás seguido. Elegilas como parada al pedir un viaje o programar una serie.</p>
        </div>
        {!borrador && (
          <button type="button" className="btn btn--primary" onClick={() => { setBorrador(vacio); setAviso(null); }}>
            Guardar un lugar
          </button>
        )}
      </div>

      {error && <Aviso>{error}</Aviso>}
      {aviso && <p className="note mb-18">{aviso}</p>}
      {borrador?.id_lugar == null && formulario && <div className="mb-18">{formulario}</div>}

      {(cargandoPerfil || (!lugares && !error)) && (
        <div className="card perfil-stack">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 48 }} />
          ))}
        </div>
      )}

      {lugares && lugares.length === 0 && !borrador && (
        <div className="empty-state empty-state--solid">
          <div className="empty-state__icon"><MapPin size={22} /></div>
          <p className="empty-state__title">Todavía no guardaste lugares</p>
          <p className="empty-state__text">
            Guardá tu depósito o tus clientes frecuentes y dejá de escribir la misma dirección en cada viaje.
          </p>
          <button type="button" className="btn btn--primary" onClick={() => setBorrador(vacio)}>Guardar un lugar</button>
        </div>
      )}

      {lugares && lugares.length > 0 && (
        <div className="admin-table">
          {lugares.map((l) =>
            borrador?.id_lugar === l.id_lugar ? (
              <div key={l.id_lugar} style={{ padding: 12 }}>{formulario}</div>
            ) : (
              <div key={l.id_lugar} className="admin-table__row" style={{ gridTemplateColumns: "1fr 2fr auto" }}>
                <span className="admin-table__strong">{l.nombre}</span>
                <span className="admin-table__muted">
                  {l.direccion}
                  {l.acceso_por_defecto
                    ? ` · ${ACCESO_LABEL[l.acceso_por_defecto]}${l.pisos_por_defecto ? ` (${l.pisos_por_defecto} pisos)` : ""}`
                    : ""}
                </span>
                <span className="cluster">
                  <button
                    type="button"
                    className="btn btn--sm"
                    onClick={() => {
                      setBorrador({
                        id_lugar: l.id_lugar,
                        nombre: l.nombre,
                        direccion: l.direccion,
                        lat: l.lat,
                        lng: l.lng,
                        acceso: l.acceso_por_defecto ?? "",
                        pisos: l.pisos_por_defecto != null ? String(l.pisos_por_defecto) : "",
                      });
                      setFormError(null);
                      setAviso(null);
                    }}
                  >
                    Editar
                  </button>
                  <button type="button" className="btn btn--sm btn--danger" onClick={() => borrar(l)}>Borrar</button>
                </span>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}

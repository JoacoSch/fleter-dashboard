"use client";

import { useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import AddressInput from "@/components/AddressInput";
import Aviso from "@/components/Aviso";
import MapaRuta, { type ParadaMapa } from "@/components/MapaRuta";
import Info from "@/components/ui/Info";
import Recibo from "@/components/ui/Recibo";
import { useOrganizacion } from "@/hooks/useOrganizacion";
import { apiPyme } from "@/lib/api-pyme";
import type { Lugar } from "@/lib/types-pyme";

/** Lugares guardados: se eligen por nombre al asignar un viaje o programar una serie. */
export default function LugaresPage() {
  const { id, loading, puede, suspendida } = useOrganizacion();
  const ve = puede("VER_VIAJES");
  const edita = puede("GESTIONAR_VIAJES") && !suspendida;

  const [lugares, setLugares] = useState<Lugar[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resaltado, setResaltado] = useState<number | null>(null);

  // Formulario
  const [texto, setTexto] = useState("");
  const [punto, setPunto] = useState<{ direccion: string; lat: number; lng: number } | null>(null);
  const [nombre, setNombre] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const [recien, setRecien] = useState<number | null>(null);
  /** Clave del AddressInput: se remonta para vaciarlo después de guardar. */
  const [claveBuscador, setClaveBuscador] = useState(0);

  const [borrando, setBorrando] = useState<number | null>(null);
  const [confirmarBorrar, setConfirmarBorrar] = useState<number | null>(null);

  useEffect(() => {
    if (id == null || !ve) return;
    apiPyme
      .lugares(id)
      .then(setLugares)
      .catch((e) => setError(e instanceof Error ? e.message : "No se pudieron cargar los lugares"));
  }, [id, ve]);

  async function guardar() {
    if (id == null || !punto || !nombre.trim()) return;
    setGuardando(true);
    setErrorForm(null);
    try {
      const l = await apiPyme.crearLugar(id, { nombre: nombre.trim(), direccion: punto.direccion, lat: punto.lat, lng: punto.lng });
      setLugares((ls) => [l, ...(ls ?? [])]);
      setRecien(l.id_lugar);
      setPunto(null);
      setNombre("");
      setTexto("");
      setClaveBuscador((k) => k + 1);
    } catch (e) {
      setErrorForm(e instanceof Error ? e.message : "No se pudo guardar el lugar");
    } finally {
      setGuardando(false);
    }
  }

  async function borrar(l: Lugar) {
    if (id == null) return;
    setBorrando(l.id_lugar);
    try {
      await apiPyme.borrarLugar(id, l.id_lugar);
      setLugares((ls) => (ls ?? []).filter((x) => x.id_lugar !== l.id_lugar));
      setConfirmarBorrar(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo borrar el lugar");
    } finally {
      setBorrando(null);
    }
  }

  if (!loading && !ve) {
    return (
      <div className="fl fl-pantalla">
        <div className="fl-pagina">
          <div className="fl-sin-permiso">
            <h1 className="fl-titulo">Lugares guardados</h1>
            <p className="fl-sub">No tenés permiso para ver los lugares. Pedíselo al dueño de la PyME desde Equipo.</p>
          </div>
        </div>
      </div>
    );
  }

  const paradas: ParadaMapa[] = punto ? [{ orden: 1, direccion: punto.direccion, latitud: punto.lat, longitud: punto.lng, etiqueta: nombre.trim() || "Lugar nuevo" }] : [];

  return (
    <div className="fl fl-pantalla lu">
      <div className="lu__izq">
        <h1 className="fl-titulo">Lugares guardados</h1>
        <p className="fl-sub lu__bajada">Direcciones que usás seguido. Aparecen con este nombre al asignar un viaje o programar una serie.</p>

        {suspendida && <Aviso tipo="warn">Tu PyME está suspendida: no podés guardar ni borrar lugares hasta regularizar el plan.</Aviso>}

        {edita && (
          <Recibo className="lu-form" cuerpo="lu-form__cuerpo">
            <h2 className="lu__sub">Guardar un lugar</h2>
            <div className="fl-campo">
              <span className="fl-etiqueta">Dirección</span>
              <div className="lu-buscar">
                <AddressInput
                  key={claveBuscador}
                  placeholder="Buscá una dirección"
                  value={texto}
                  onChange={(t) => {
                    setTexto(t);
                    setPunto(null);
                  }}
                  onSelect={(p) => {
                    setTexto(p.address);
                    setPunto({ direccion: p.address, lat: p.lat, lng: p.lng });
                  }}
                  onClear={() => setPunto(null)}
                />
              </div>
            </div>
            {punto && (
              <div className="lu-form__resto fl-imprime">
                <label className="fl-campo">
                  <span className="fl-etiqueta lu-etq">
                    Nombre <Info>Es para tu equipo: el chofer sólo ve la dirección.</Info>
                  </span>
                  <input className="fl-campo__control" maxLength={80} placeholder="Ej.: Depósito Corrientes" value={nombre} onChange={(e) => setNombre(e.target.value)} />
                </label>
                {errorForm && <p className="fl-error">{errorForm}</p>}
                <button type="button" className="fl-btn fl-btn--principal" disabled={!nombre.trim() || guardando} onClick={guardar}>
                  {guardando ? "Guardando…" : "Guardar lugar"}
                </button>
              </div>
            )}
          </Recibo>
        )}

        <section className="lu-lista fl-tarjeta">
          <div className="lu-lista__cabeza">
            <h2 className="lu__sub">Tus lugares</h2>
            {lugares && <span className="fl-sub">{lugares.length}</span>}
          </div>
          {error && <Aviso>{error}</Aviso>}
          {lugares === null && !error ? (
            [0, 1, 2].map((i) => <span key={i} className="fl-esq" style={{ height: 48, margin: "6px 0" }} />)
          ) : lugares && lugares.length === 0 ? (
            <p className="fl-sub lu-lista__vacia">Todavía no guardaste lugares. Buscá una dirección arriba para empezar.</p>
          ) : (
            <ul>
              {lugares?.map((l) => (
                <li
                  key={l.id_lugar}
                  className={`lu-fila${resaltado === l.id_lugar ? " is-sobre" : ""}${recien === l.id_lugar ? " is-nuevo" : ""}`}
                  onMouseEnter={() => setResaltado(l.id_lugar)}
                  onMouseLeave={() => setResaltado(null)}
                >
                  <MapPin size={18} className="lu-fila__pin" />
                  <span className="lu-fila__txt">
                    <strong>{l.nombre}</strong>
                    <small>{l.direccion}</small>
                  </span>
                  {edita &&
                    (confirmarBorrar === l.id_lugar ? (
                      <span className="lu-fila__conf">
                        <button type="button" className="fl-btn fl-btn--peligro-texto" disabled={borrando === l.id_lugar} onClick={() => borrar(l)}>
                          {borrando === l.id_lugar ? "Borrando…" : "Sí, borrar"}
                        </button>
                        <button type="button" className="fl-btn fl-btn--texto" onClick={() => setConfirmarBorrar(null)}>
                          No
                        </button>
                      </span>
                    ) : (
                      <button type="button" className="fl-btn fl-btn--peligro-texto lu-fila__borrar" onClick={() => setConfirmarBorrar(l.id_lugar)}>
                        Borrar
                      </button>
                    ))}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="lu__mapa">
        <MapaRuta
          paradas={paradas}
          textoVacio=""
          lugares={(lugares ?? []).map((l) => ({ id: l.id_lugar, nombre: l.nombre, lat: l.lat, lng: l.lng }))}
          resaltado={resaltado ?? recien}
          encuadrarLugares
        />
      </div>
    </div>
  );
}

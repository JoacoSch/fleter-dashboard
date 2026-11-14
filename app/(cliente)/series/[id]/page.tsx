"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, MapPin } from "lucide-react";
import { useOrganizacion } from "@/hooks/useOrganizacion";
import { apiPyme } from "@/lib/api-pyme";
import { ESTADO_LABEL } from "@/lib/estados";
import { ESTADO_SERIE_LABEL, describirRecurrencia, fmtFechaCorta } from "@/lib/series";
import { fmtDiaLargo, fmtHora24 } from "@/lib/viajes";
import type { SerieDetalle } from "@/lib/types-pyme";
import Aviso from "@/components/Aviso";
import { cargaDeclarada, textoServicio } from "@/lib/precio-v2";

/** Detalle de una serie con el estado actual de cada viaje que generó. */
export default function SerieDetallePage() {
  const idSerie = Number(useParams().id);
  const { id: orgId } = useOrganizacion();
  const [serie, setSerie] = useState<SerieDetalle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [accionError, setAccionError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const cargar = useCallback(async () => {
    if (orgId == null) return;
    try {
      setSerie(await apiPyme.serie(orgId, idSerie));
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo cargar la serie");
    }
  }, [orgId, idSerie]);

  useEffect(() => {
    if (orgId == null) return;
    apiPyme
      .serie(orgId, idSerie)
      .then(setSerie)
      .catch((e) => setError(e instanceof Error ? e.message : "No se pudo cargar la serie"));
  }, [orgId, idSerie]);

  async function cancelar() {
    if (orgId == null || !serie) return;
    const ok = window.confirm(
      "¿Cancelar la serie? Los viajes que ya se crearon NO se cancelan: si querés sacarlos, cancelalos uno por uno."
    );
    if (!ok) return;
    setEnviando(true);
    setAccionError(null);
    try {
      await apiPyme.cancelarSerie(orgId, idSerie);
      setAviso("Serie cancelada. Sus viajes no se modificaron.");
    } catch (e) {
      setAccionError(
        (e as { status?: number })?.status === 409
          ? "La serie cambió mientras la cancelabas. Ya la recargamos: revisala."
          : e instanceof Error
            ? e.message
            : "No se pudo cancelar la serie"
      );
    } finally {
      await cargar();
      setEnviando(false);
    }
  }

  const volver = (
    <Link href="/series" className="btn btn--ghost back-link">
      <ArrowLeft size={14} /> Series
    </Link>
  );

  if (error) return <div>{volver}<Aviso>{error}</Aviso></div>;
  if (!serie) return <div>{volver}<div className="card skeleton" style={{ height: 280 }} /></div>;

  const paradas = [...(serie.paradas ?? [])].sort((a, b) => a.orden - b.orden);

  return (
    <div className="page-wide">
      {volver}
      <div className="section-header section-header--top">
        <div>
          <h2>Serie #{serie.id_serie} <span className={`serie-estado serie-estado--${serie.estado}`}>{ESTADO_SERIE_LABEL[serie.estado]}</span></h2>
          <p>
            {describirRecurrencia(serie)} (hora de Argentina), del {fmtFechaCorta(serie.fecha_desde)} al {fmtFechaCorta(serie.fecha_hasta)}
            {serie.conductor ? ` · ${serie.conductor.nombre} ${serie.conductor.apellido}` : ""}
          </p>
        </div>
        {serie.estado === "ACTIVA" && (
          <button type="button" className="btn btn--danger" onClick={cancelar} disabled={enviando}>
            {enviando ? "Cancelando..." : "Cancelar serie"}
          </button>
        )}
      </div>

      {aviso && <p className="note mb-18">{aviso}</p>}
      {accionError && <Aviso>{accionError}</Aviso>}
      {serie.estado === "BORRADA" && (
        <Aviso tipo="warn">La serie se borró al desvincular al chofer. Sus viajes pendientes se cancelaron.</Aviso>
      )}

      <div className="vd__grid">
        <div className="vd__col">
          <div className="card">
            <p className="card-title">Viajes</p>
            <p className="card-sub">Se editan, reasignan y cancelan uno por uno, desde cada viaje. El cambio no afecta al resto.</p>
            <div className="admin-table">
              {serie.viajes.length === 0 && <div className="admin-table__empty">Esta serie no tiene viajes.</div>}
              {serie.viajes.map((v) => (
                <Link key={v.id_viaje} href={`/viajes/${v.id_viaje}`} className="admin-table__row admin-table__row--link" style={{ gridTemplateColumns: "0.6fr 1.8fr 0.6fr 1fr" }}>
                  <span className="admin-table__strong">VJ-{v.id_viaje}</span>
                  <span>{fmtDiaLargo(v.fecha_programada)}</span>
                  <span className="admin-table__muted">{fmtHora24(v.fecha_programada)} h</span>
                  <span><span className={`status ${v.estado}`}>{ESTADO_LABEL[v.estado] ?? v.estado}</span></span>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="vd__col">
          <div className="card">
            <p className="card-title">Recorrido</p>
            <p className="card-sub">Se copió a cada viaje al crear la serie.</p>
            <div className="timeline">
              {paradas.map((p) => (
                <div className="tl-item" key={p.orden}>
                  <div className="tl-marker">
                    <span className="tl-marker__dot" />
                    <span className="tl-marker__line" />
                  </div>
                  <div className="tl-body">
                    {p.lugar && (
                      <span className={`tl-lugar${p.lugar.activo ? "" : " tl-lugar--borrado"}`}>
                        <MapPin size={11} /> {p.lugar.nombre}{p.lugar.activo ? "" : " (borrado)"}
                      </span>
                    )}
                    <strong>{p.orden}. {p.direccion ?? "Sin dirección"}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <p className="card-title">Carga</p>
            <div className="kv-grid">
              <div className="kv">
                <span>Motivo</span>
                <strong className={serie.motivo ? "kv__texto" : undefined}>{serie.motivo || "—"}</strong>
              </div>
              {textoServicio(serie) && (
                <div className="kv"><span>Servicio</span><strong>{textoServicio(serie)}</strong></div>
              )}
              {cargaDeclarada(serie).map(([k, v]) => (
                <div className="kv" key={k}><span>{k}</span><strong>{v}</strong></div>
              ))}
              <div className="kv">
                <span>Indicaciones</span>
                <strong className={serie.descripcion ? "kv__texto" : undefined}>{serie.descripcion || "—"}</strong>
              </div>
            </div>
            <p className="note" style={{ marginTop: 8 }}>Cada viaje tiene su propio precio estimado, según el tráfico de su fecha: miralo en el viaje.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

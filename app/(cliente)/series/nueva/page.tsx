"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Truck } from "lucide-react";
import SerieForm from "@/components/SerieForm";
import { useOrganizacion } from "@/hooks/useOrganizacion";
import { apiPyme } from "@/lib/api-pyme";
import { describirRecurrencia, fmtFechaCorta } from "@/lib/series";
import { fmtDiaLargo, fmtHora24 } from "@/lib/viajes";
import type { Chofer, Lugar, SerieCreada } from "@/lib/types-pyme";
import Aviso from "@/components/Aviso";

const MOTIVO_SALTEADA: Record<string, string> = {
  PASADA: "ya pasó",
  SIN_ANTICIPACION: "sin la anticipación mínima",
};

export default function NuevaSeriePage() {
  const router = useRouter();
  const { id, loading: cargandoPerfil } = useOrganizacion();
  const [choferes, setChoferes] = useState<Chofer[] | null>(null);
  const [lugares, setLugares] = useState<Lugar[]>([]);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [creada, setCreada] = useState<SerieCreada | null>(null);
  const [facturaA, setFacturaA] = useState<boolean | null>(null);

  useEffect(() => {
    if (id == null) return;
    apiPyme
      .choferes(id)
      .then(setChoferes)
      .catch((e) => setErrorCarga(e instanceof Error ? e.message : "No se pudieron cargar los choferes"));
    apiPyme.lugares(id).then(setLugares).catch(() => {});
    apiPyme.organizacion(id).then((o) => setFacturaA(o.factura_a_por_defecto ?? null)).catch(() => {});
  }, [id]);

  const volver = (
    <Link href="/series" className="btn btn--ghost back-link">
      <ArrowLeft size={14} /> Series
    </Link>
  );

  if (creada) {
    const { serie, viajes, salteadas, ajustadas } = creada;
    return (
      <div>
        {volver}
        <div className="section-header" style={{ marginBottom: 24 }}>
          <h2>Serie #{serie.id_serie} creada</h2>
          <p>
            {describirRecurrencia(serie)}, del {fmtFechaCorta(serie.fecha_desde)} al {fmtFechaCorta(serie.fecha_hasta)}.
            Le asignamos {viajes.length} viaje{viajes.length !== 1 ? "s" : ""} a {serie.conductor?.nombre ?? "tu chofer"}:
            los confirma uno por uno.
          </p>
        </div>
        <div className="card stack" style={{ maxWidth: 560 }}>
          {salteadas.length > 0 && (
            <Aviso tipo="warn">
              No se crearon {salteadas.length} fecha{salteadas.length !== 1 ? "s" : ""}:{" "}
              {salteadas.map((s) => `${fmtFechaCorta(s.fecha)} (${MOTIVO_SALTEADA[s.motivo] ?? s.motivo})`).join(", ")}.
            </Aviso>
          )}
          {ajustadas.length > 0 && (
            <p className="note">
              Pasamos al último día del mes: {ajustadas.map((a) => fmtFechaCorta(a.fecha)).join(", ")}.
            </p>
          )}
          <div className="admin-table">
            {viajes.slice(0, 8).map((v) => (
              <Link key={v.id_viaje} href={`/viajes/${v.id_viaje}`} className="admin-table__row admin-table__row--link" style={{ gridTemplateColumns: "0.6fr 2fr 0.6fr" }}>
                <span className="admin-table__strong">VJ-{v.id_viaje}</span>
                <span>{fmtDiaLargo(v.fecha_programada)}</span>
                <span className="admin-table__muted">{fmtHora24(v.fecha_programada)} h</span>
              </Link>
            ))}
            {viajes.length > 8 && <div className="admin-table__empty">y {viajes.length - 8} más</div>}
          </div>
          <div className="cluster">
            <button className="btn btn--primary" onClick={() => router.push(`/series/${serie.id_serie}`)}>Ver la serie</button>
            <button className="btn btn--ghost" onClick={() => setCreada(null)}>Programar otra</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      {volver}
      <div className="section-header" style={{ marginBottom: 24 }}>
        <h2>Programar una serie</h2>
        <p>Un recorrido que se repite. Creamos de una vez todos los viajes y se los asignamos a tu chofer.</p>
      </div>

      {errorCarga && <Aviso>{errorCarga}</Aviso>}

      {(cargandoPerfil || (!choferes && !errorCarga)) && <div className="card skeleton" style={{ maxWidth: 560, height: 320 }} />}

      {choferes && choferes.length === 0 && (
        <div className="empty-state empty-state--solid" style={{ maxWidth: 560 }}>
          <div className="empty-state__icon"><Truck size={22} /></div>
          <p className="empty-state__title">Primero sumá un chofer</p>
          <p className="empty-state__text">Las series se asignan a un chofer de tu PyME.</p>
          <Link href="/equipo" className="btn btn--primary">Generar un código</Link>
        </div>
      )}

      {choferes && choferes.length > 0 && id != null && (
        <SerieForm
          key={facturaA === null ? "sin-pyme" : "con-pyme"}
          orgId={id}
          facturaAPorDefecto={facturaA}
          choferes={choferes}
          lugares={lugares}
          onSubmit={async (b) => setCreada(await apiPyme.crearSerie(id, b))}
        />
      )}
    </div>
  );
}

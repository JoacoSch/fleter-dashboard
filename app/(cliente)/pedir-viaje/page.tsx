"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Truck } from "lucide-react";
import ViajeForm, { type ViajeFormEnvio } from "@/components/ViajeForm";
import { useOrganizacion } from "@/hooks/useOrganizacion";
import { apiPyme } from "@/lib/api-pyme";
import { formatARS } from "@/lib/utils";
import { formatHoras } from "@/lib/viajes";
import type { Chofer, Lugar, ViajePyme } from "@/lib/types-pyme";

const ZONA_LABEL: Record<string, string> = {
  CABA: "CABA",
  PROVINCIA: "Provincia",
  MIXTO: "CABA + Provincia",
};

export default function PedirViajePage() {
  const router = useRouter();
  const { id, loading: cargandoPerfil } = useOrganizacion();
  const [choferes, setChoferes] = useState<Chofer[] | null>(null);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [lugares, setLugares] = useState<Lugar[]>([]);
  const [creado, setCreado] = useState<ViajePyme | null>(null);

  useEffect(() => {
    if (id == null) return;
    apiPyme
      .choferes(id)
      .then(setChoferes)
      .catch((e) => setErrorCarga(e instanceof Error ? e.message : "No se pudieron cargar los choferes"));
    // Opcional: si falla, se pide el viaje escribiendo las direcciones.
    apiPyme.lugares(id).then(setLugares).catch(() => {});
  }, [id]);

  async function crear(v: ViajeFormEnvio) {
    if (id == null || v.id_conductor == null) return;
    setCreado(
      await apiPyme.crearViaje(id, {
        id_conductor: v.id_conductor,
        fecha_programada: v.fecha_programada,
        paradas: v.paradas,
        condiciones_requeridas: v.condiciones_requeridas,
        ...(v.descripcion ? { descripcion: v.descripcion } : {}),
      })
    );
  }

  if (creado) {
    return (
      <div>
        <div className="section-header" style={{ marginBottom: 24 }}>
          <h2>Viaje asignado</h2>
          <p>
            Le avisamos a {creado.conductor?.nombre ?? "tu chofer"}. Cuando lo confirme con su vehículo, queda listo.
          </p>
        </div>
        <div className="card" style={{ maxWidth: 520 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 16, alignItems: "flex-start" }}>
            <div>
              <p className="metric__label">N° de viaje</p>
              <p style={{ fontFamily: "var(--font-mono)", fontSize: 18, color: "var(--ink)", marginTop: 4 }}>VJ-{creado.id_viaje}</p>
            </div>
            <div>
              <p className="metric__label">Estado</p>
              <span className="status ASIGNADO" style={{ marginTop: 4, display: "inline-flex" }}>Esperando confirmación</span>
            </div>
            <div>
              <p className="metric__label">Zona</p>
              <p style={{ fontSize: 15, color: "var(--ink)", marginTop: 4 }}>{ZONA_LABEL[creado.zona] ?? creado.zona}</p>
            </div>
            {creado.estimado && (
              <div>
                <p className="metric__label">Duración estimada</p>
                <p style={{ fontSize: 15, color: "var(--ink)", marginTop: 4 }}>
                  {formatHoras(creado.estimado.total_horas)}{" "}
                  <span className="muted">(manejo {formatHoras(creado.estimado.manejo_horas)} · peón {formatHoras(creado.estimado.peon_horas)})</span>
                </p>
              </div>
            )}
            {creado.precio_estimado != null && creado.precio_estimado > 0 && (
              <div>
                <p className="metric__label">Precio estimado</p>
                <p style={{ fontFamily: "var(--font-display)", fontSize: 24, color: "var(--ink)", marginTop: 4 }}>
                  {formatARS(creado.precio_estimado)}
                </p>
              </div>
            )}
            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <button className="btn btn--primary" onClick={() => router.push(`/viajes/${creado.id_viaje}`)}>
                Ver el viaje
              </button>
              <button className="btn btn--ghost" onClick={() => setCreado(null)}>
                Pedir otro viaje
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="section-header" style={{ marginBottom: 24 }}>
        <h2>Pedir un viaje</h2>
        <p>
          Elegí el chofer y completá el recorrido: se lo asignamos directo. ¿Se repite?{" "}
          <Link href="/series/nueva">Programalo como serie</Link>.
        </p>
      </div>

      {errorCarga && <div className="error-banner mb-18">{errorCarga}</div>}

      {(cargandoPerfil || (!choferes && !errorCarga)) && <div className="card skeleton" style={{ maxWidth: 560, height: 320 }} />}

      {choferes && choferes.length === 0 && (
        <div className="empty-state empty-state--solid" style={{ maxWidth: 560 }}>
          <div className="empty-state__icon"><Truck size={22} /></div>
          <p className="empty-state__title">Primero sumá un chofer</p>
          <p className="empty-state__text">
            Los viajes se asignan a un chofer de tu PyME. Generá un código de invitación y pasáselo para que se vincule.
          </p>
          <Link href="/equipo" className="btn btn--primary">Generar un código</Link>
        </div>
      )}

      {choferes && choferes.length > 0 && (
        <ViajeForm choferes={choferes} lugares={lugares} submitLabel="Asignar viaje" enviandoLabel="Asignando..." onSubmit={crear} />
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import ViajeForm, { aFechaLocal, type ViajeFormEnvio, type ViajeFormValores } from "@/components/ViajeForm";
import { useOrganizacion } from "@/hooks/useOrganizacion";
import { apiPyme } from "@/lib/api-pyme";
import type { Lugar, ViajePyme } from "@/lib/types-pyme";
import type { ParadaForm } from "@/components/ParadasEditor";
import Aviso from "@/components/Aviso";

const esCarrera = (e: unknown) => (e as { status?: number })?.status === 409;

/** Editar un viaje ASIGNADO o CONFIRMADO. Si estaba CONFIRMADO vuelve a ASIGNADO y el chofer reconfirma. */
export default function EditarViajePage() {
  const router = useRouter();
  const idViaje = Number(useParams().id);
  const { id: orgId } = useOrganizacion();
  const [viaje, setViaje] = useState<ViajePyme | null>(null);
  const [lugares, setLugares] = useState<Lugar[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (orgId == null) return;
    apiPyme
      .viaje(orgId, idViaje)
      .then(setViaje)
      .catch((e) => setError(e instanceof Error ? e.message : "Error al cargar el viaje"));
    // Sin lugares el formulario funciona igual: las paradas quedan como dirección.
    apiPyme.lugares(orgId).then(setLugares).catch(() => setLugares([]));
  }, [orgId, idViaje]);

  async function guardar(v: ViajeFormEnvio) {
    if (orgId == null) return;
    try {
      // `id_conductor` no se edita acá: el chofer se cambia con "Reasignar".
      const { id_conductor: _ignorado, ...edicion } = v;
      void _ignorado;
      await apiPyme.editarViaje(orgId, idViaje, edicion);
    } catch (e) {
      if (esCarrera(e)) {
        throw new Error("El viaje cambió de estado mientras lo editabas. Volvé al detalle, recargalo y probá de nuevo.");
      }
      throw e;
    }
    router.push(`/viajes/${idViaje}`);
  }

  const volver = (
    <Link href={`/viajes/${idViaje}`} className="btn btn--ghost back-link">
      <ArrowLeft size={14} /> Volver al viaje
    </Link>
  );

  if (error) return <div>{volver}<Aviso>{error}</Aviso></div>;
  if (!viaje || !lugares) return <div>{volver}<div className="card skeleton" style={{ maxWidth: 560, height: 320 }} /></div>;

  if (viaje.estado !== "ASIGNADO" && viaje.estado !== "CONFIRMADO") {
    return (
      <div>
        {volver}
        <Aviso>Este viaje ya no se puede editar: está {viaje.estado.toLowerCase()}.</Aviso>
      </div>
    );
  }

  const inicial: ViajeFormValores = {
    fecha: aFechaLocal(new Date(viaje.fecha_programada)),
    paradas: [...viaje.paradas]
      .sort((a, b) => a.orden - b.orden)
      .map((p, i): ParadaForm => {
        const base: ParadaForm = {
          id: i + 1,
          lat: p.latitud,
          lng: p.longitud,
          direccion: p.direccion ?? "",
          acceso: p.acceso ?? "",
          pisos: p.pisos != null ? String(p.pisos) : "",
          operacion: p.operacion ?? "",
        };
        // Mandar `{ id_lugar }` vuelve a copiar el lugar. Sólo se conserva el vínculo si el lugar sigue
        // activo y en el mismo punto: si lo movieron después, guardar no tiene que mover esta parada.
        const l = lugares.find((x) => x.id_lugar === p.id_lugar);
        return l && l.lat === p.latitud && l.lng === p.longitud
          ? { ...base, id_lugar: l.id_lugar, nombreLugar: l.nombre }
          : base;
      }),
    motivo: viaje.motivo ?? "",
    descripcion: viaje.descripcion ?? "",
    datos: viaje,
  };

  return (
    <div>
      {volver}
      <div className="section-header" style={{ marginBottom: 24 }}>
        <h2>Editar VJ-{viaje.id_viaje}</h2>
        <p>Para cambiar de chofer usá «Reasignar» en el detalle del viaje.</p>
      </div>
      {!viaje.motivo && (
        <Aviso tipo="warn">
          Este viaje es anterior al motivo obligatorio: completalo para poder guardar los cambios.
        </Aviso>
      )}
      {viaje.estado === "CONFIRMADO" && (
        <Aviso tipo="warn">
          El chofer ya lo confirmó. Si guardás cambios, el viaje vuelve a «Asignado» y tiene que confirmarlo de nuevo.
        </Aviso>
      )}
      <ViajeForm
        modo="editar"
        orgId={orgId}
        inicial={inicial}
        lugares={lugares}
        submitLabel="Guardar cambios"
        enviandoLabel="Guardando..."
        onSubmit={guardar}
      />
    </div>
  );
}

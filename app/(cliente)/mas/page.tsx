"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, ChevronRight, MapPin, ReceiptText, User, Users } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useOrganizacion } from "@/hooks/useOrganizacion";
import { useCelular } from "@/hooks/useCelular";
import { apiPyme } from "@/lib/api-pyme";
import { BarraArriba } from "@/components/celular/Barras";
import { Avatar, Fila, Grupo, IconoFila } from "@/components/celular/Lista";
import Hoja from "@/components/celular/Hoja";

/**
 * Más (sólo existe en el celu): tu perfil arriba y las secciones agrupadas — Viajes (Series, Lugares,
 * Facturación) y Tu PyME (Choferes, Equipo). En la compu esas secciones están en el encabezado.
 */
export default function MasPage() {
  const router = useRouter();
  const celular = useCelular();
  const { profile, logout } = useAuth();
  const { id, nombre: nombrePyme, esDueno, puede } = useOrganizacion();
  const verViajes = puede("VER_VIAJES");
  const verChoferes = puede("CHOFERES") || puede("GESTIONAR_VIAJES");

  const [series, setSeries] = useState<number | null>(null);
  const [lugares, setLugares] = useState<number | null>(null);
  const [choferes, setChoferes] = useState<number | null>(null);
  const [miembros, setMiembros] = useState<number | null>(null);
  const [salir, setSalir] = useState(false);
  const [saliendo, setSaliendo] = useState(false);

  // En la compu esta pantalla no existe: se va al inicio.
  useEffect(() => {
    if (window.matchMedia && !window.matchMedia("(max-width: 759px)").matches) router.replace("/panel");
  }, [router]);

  useEffect(() => {
    if (id == null) return;
    if (verViajes) {
      apiPyme.series(id, "ACTIVA").then((s) => setSeries(s.length)).catch(() => {});
      apiPyme.lugares(id).then((l) => setLugares(l.length)).catch(() => {});
    }
    if (verChoferes) apiPyme.choferes(id).then((c) => setChoferes(c.length)).catch(() => {});
    apiPyme.miembros(id).then((m) => setMiembros(m.length)).catch(() => {});
  }, [id, verViajes, verChoferes]);

  if (!celular) return null;

  const nombre = profile ? `${profile.nombre} ${profile.apellido}` : "";

  async function cerrarSesion() {
    setSaliendo(true);
    try {
      await logout();
      router.replace("/login");
    } finally {
      setSaliendo(false);
    }
  }

  return (
    <div className="fl fl-pantalla cel-pantalla">
      <BarraArriba titulo="Más" logo />
      <div className="cel-cuerpo">
        <Link href="/perfil" className="cel-perfil-tarjeta">
          <Avatar nombre={nombre || "?"} tono="lleno" />
          <span className="cel-perfil-tarjeta__textos">
            <span className="cel-perfil-tarjeta__nombre">{nombre}</span>
            <span className="cel-perfil-tarjeta__sub">
              {nombrePyme}
              {nombrePyme && ` · ${esDueno ? "Dueño" : "Miembro"}`}
            </span>
            <span className="cel-perfil-tarjeta__link">Ver tu perfil</span>
          </span>
          <ChevronRight className="cel-fila__flecha" size={20} aria-hidden="true" />
        </Link>

        {verViajes && (
          <Grupo titulo="Viajes">
            <Fila
              href="/series"
              icono={
                <IconoFila>
                  <ArrowLeftRight size={18} />
                </IconoFila>
              }
              titulo="Series"
              valor={series != null ? `${series} ${series === 1 ? "activa" : "activas"}` : undefined}
            />
            <Fila
              href="/lugares"
              icono={
                <IconoFila>
                  <MapPin size={18} />
                </IconoFila>
              }
              titulo="Lugares guardados"
              valor={lugares ?? undefined}
            />
            <Fila
              href="/facturacion"
              icono={
                <IconoFila>
                  <ReceiptText size={18} />
                </IconoFila>
              }
              titulo="Facturación"
            />
          </Grupo>
        )}

        <Grupo titulo="Tu PyME">
          {verChoferes && (
            <Fila
              href="/choferes"
              icono={
                <IconoFila>
                  <User size={18} />
                </IconoFila>
              }
              titulo="Choferes"
              valor={choferes ?? undefined}
            />
          )}
          <Fila
            href="/equipo"
            icono={
              <IconoFila>
                <Users size={18} />
              </IconoFila>
            }
            titulo="Equipo"
            valor={miembros != null ? `${miembros} ${miembros === 1 ? "miembro" : "miembros"}` : undefined}
          />
        </Grupo>

        <Grupo>
          <Fila titulo="Cerrar sesión" onClick={() => setSalir(true)} flecha={false} />
        </Grupo>

        <p className="cel-lema">Fleter · Tu logística, de punta a punta</p>
      </div>

      <Hoja
        abierta={salir}
        onCerrar={() => !saliendo && setSalir(false)}
        titulo="¿Cerrar sesión?"
        acciones={
          <>
            <button type="button" className="fl-btn fl-btn--principal fl-btn--grande fl-btn--ancho" onClick={cerrarSesion} disabled={saliendo}>
              {saliendo ? "Un momento…" : "Cerrar sesión"}
            </button>
            <button type="button" className="fl-btn fl-btn--secundario fl-btn--grande fl-btn--ancho" onClick={() => setSalir(false)} disabled={saliendo}>
              Cancelar
            </button>
          </>
        }
      >
        <p>Vas a tener que volver a entrar con tu email o con Google.</p>
      </Hoja>
    </div>
  );
}

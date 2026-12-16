"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect, useCallback, useSyncExternalStore } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useSocket } from "@/hooks/useSocket";
import { useOrganizacion } from "@/hooks/useOrganizacion";
import { apiPyme } from "@/lib/api-pyme";
import { esEnCurso } from "@/lib/estados";
import type { ReactNode } from "react";
import type { SessionUser } from "@/lib/auth-server";
import type { Permiso } from "@/lib/types-pyme";
import Isotipo from "@/components/Isotipo";
import Aviso from "@/components/Aviso";
import Capsula, { type ItemCapsula } from "@/components/ui/Capsula";
import { SesionServidorProvider } from "@/hooks/useSesionServidor";
import { useCelular } from "@/hooks/useCelular";
import { BarraAbajo, BarraArriba, type LugarBarraAbajo } from "@/components/celular/Barras";

interface ViajeResumen {
  id_viaje: number;
  estado: string;
}

type Seccion = "analytics" | "viajes" | "en-curso" | "series" | "lugares" | "facturacion" | "choferes" | "equipo";

/** Sección del menú que corresponde a la ruta (`null` en Asignar, Perfil y las que no están en el menú). */
export function seccionDeRuta(pathname: string): Seccion | null {
  if (pathname === "/panel") return "analytics";
  if (pathname === "/viaje-activo") return "en-curso";
  if (pathname === "/viajes" || /^\/viajes\/\d+/.test(pathname)) return "viajes";
  if (pathname.startsWith("/series")) return "series";
  if (pathname.startsWith("/lugares")) return "lugares";
  if (pathname.startsWith("/facturacion")) return "facturacion";
  if (pathname.startsWith("/choferes")) return "choferes";
  if (pathname.startsWith("/equipo")) return "equipo";
  return null;
}

/**
 * Celular: las pantallas nuevas dibujan su propia barra de arriba; las que no cambian (Viajes, un
 * viaje, En curso, Series, Facturación) usan esta, con el título de la ruta.
 */
function barraDeRuta(pathname: string): { titulo: string; volver?: string } | null {
  if (pathname === "/viajes") return { titulo: "Viajes" };
  const viaje = /^\/viajes\/(\d+)$/.exec(pathname);
  if (viaje) return { titulo: `VJ-${viaje[1]}`, volver: "/viajes" };
  if (pathname === "/viaje-activo") return { titulo: "En curso" };
  if (pathname === "/series") return { titulo: "Series", volver: "/mas" };
  if (/^\/series\/\d+/.test(pathname)) return { titulo: "Serie", volver: "/series" };
  if (pathname.startsWith("/facturacion")) return { titulo: "Facturación", volver: "/mas" };
  return null;
}

/** Celular: pantallas a pantalla completa (mapa arriba y hoja abajo), sin barra de abajo. */
function esPantallaCompleta(pathname: string): boolean {
  return pathname === "/pedir-viaje" || pathname === "/series/nueva" || /^\/viajes\/\d+\/editar$/.test(pathname);
}

function lugarBarraAbajo(pathname: string): LugarBarraAbajo {
  if (pathname === "/panel") return "inicio";
  if (pathname === "/viajes" || /^\/viajes\/\d+/.test(pathname)) return "viajes";
  if (pathname === "/viaje-activo") return "en-curso";
  if (pathname === "/pedir-viaje") return null;
  return "mas";
}

/** Quién ve cada ítem del menú (pedido del 12-2026). Equipo, siempre. */
const PERMISO_DE: Record<Seccion, Permiso[] | null> = {
  analytics: ["ANALYTICS"],
  viajes: ["VER_VIAJES"],
  "en-curso": ["VER_VIAJES"],
  series: ["VER_VIAJES"],
  lugares: ["VER_VIAJES"],
  facturacion: ["VER_VIAJES"],
  choferes: ["CHOFERES", "GESTIONAR_VIAJES"],
  equipo: null,
};

export default function ClienteShell({
  user,
  children,
}: {
  user: SessionUser;
  children: ReactNode;
}) {
  // El guard server-side (requirePyme) ya garantizó la sesión y el rol antes de renderizar. `user`
  // (resuelto en el servidor) es la identidad estable; `useAuth` trae el perfil vivo.
  const { profile, refreshProfile } = useAuth();
  const nombre = profile?.nombre ?? user.nombre;
  const apellido = profile?.apellido ?? user.apellido;
  const orgId = profile?.organizacion?.id_organizacion ?? user.organizacion?.id_organizacion ?? null;
  const org = useOrganizacion();
  const { suscripcion } = org;
  // En MOCK el perfil ya existe en el primer render del cliente (no en el servidor): filtrar el menú
  // por permisos y mostrar la suspensión recién después de montar evita que el HTML no coincida.
  const montado = useSyncExternalStore(() => () => {}, () => true, () => false);
  const suspendida = montado && org.suspendida;
  const puede = montado ? org.puede : () => true;
  const verViajes = puede("VER_VIAJES");

  const pathname = usePathname();
  const router = useRouter();

  const [totalViajes, setTotalViajes] = useState(0);
  const [activos, setActivos] = useState<ViajeResumen[]>([]);

  const aplicarViajes = useCallback((data: ViajeResumen[]) => {
    setTotalViajes(data.length);
    // "En curso" = físicamente arrancado. Un viaje asignado o confirmado no es un viaje en curso.
    setActivos(data.filter((v) => esEnCurso(v.estado)));
  }, []);

  useEffect(() => {
    if (orgId == null || !verViajes) return;
    apiPyme.viajes(orgId).then(aplicarViajes).catch(() => {});
  }, [orgId, verViajes, aplicarViajes]);

  // Tiempo real: la sala `organizacion:{id}` trae los eventos de todos los viajes de la PyME (sólo a
  // quien tiene VER_VIAJES). Ante cualquier cambio se relee la lista (los payloads son parciales).
  const { socket } = useSocket();
  const [avisos, setAvisos] = useState<{ id: number; texto: string; id_viaje: number }[]>([]);

  useEffect(() => {
    if (!socket || orgId == null) return;
    const refrescar = () => {
      if (verViajes) void apiPyme.viajes(orgId).then(aplicarViajes).catch(() => {});
    };
    const avisar = (texto: string, id_viaje: number) =>
      setAvisos((prev) => [{ id: Date.now() + id_viaje, texto, id_viaje }, ...prev].slice(0, 3));

    const eventos = [
      "viaje:asignado", "viaje:desasignado", "viaje:editado", "viaje:confirmado",
      "viaje:iniciado", "viaje:estado_cambiado", "viaje:finalizado",
    ];
    for (const ev of eventos) socket.on(ev, refrescar);

    const onRechazado = (d: { id_viaje: number }) => {
      avisar(`El chofer rechazó el viaje VJ-${d.id_viaje}.`, d.id_viaje);
      refrescar();
    };
    const onCancelado = (d: { id_viaje: number; causa?: string }) => {
      // Si la canceló la propia PyME ya lo sabe; sólo se avisa del resto.
      if (d.causa && d.causa !== "ORGANIZACION") {
        const quien = d.causa === "CHOFER" ? "el chofer" : d.causa === "ADMIN" ? "Fleter" : "una desvinculación";
        avisar(`VJ-${d.id_viaje} fue cancelado por ${quien}.`, d.id_viaje);
      }
      refrescar();
    };
    const onVencido = (d: { id_viaje: number }) => {
      avisar(`VJ-${d.id_viaje} venció: el chofer no lo inició a tiempo.`, d.id_viaje);
      refrescar();
    };
    // Permisos o membresía que cambian en vivo: se relee el perfil sin recargar. Si lo sacaron de
    // la PyME (o se fue desde otra pestaña), queda huérfano: a onboarding.
    const onPermisos = (d: { id_organizacion: number; miembro?: boolean }) => {
      if (d.miembro === false) {
        void refreshProfile().finally(() => router.replace("/onboarding"));
        return;
      }
      void refreshProfile();
    };
    const onSuscripcion = () => void refreshProfile();

    // Una serie trae un solo evento con todos sus viajes (no un `viaje:asignado` por cada uno).
    socket.on("serie:asignada", refrescar);
    socket.on("viaje:rechazado", onRechazado);
    socket.on("viaje:cancelado", onCancelado);
    socket.on("viaje:vencido", onVencido);
    socket.on("organizacion:permisos_actualizados", onPermisos);
    socket.on("organizacion:suscripcion_actualizada", onSuscripcion);

    return () => {
      for (const ev of eventos) socket.off(ev, refrescar);
      socket.off("serie:asignada", refrescar);
      socket.off("viaje:rechazado", onRechazado);
      socket.off("viaje:cancelado", onCancelado);
      socket.off("viaje:vencido", onVencido);
      socket.off("organizacion:permisos_actualizados", onPermisos);
      socket.off("organizacion:suscripcion_actualizada", onSuscripcion);
    };
  }, [socket, orgId, verViajes, aplicarViajes, refreshProfile, router]);

  const visible = (s: Seccion) => {
    const req = PERMISO_DE[s];
    return !req || req.some((p) => puede(p));
  };

  const items: ItemCapsula<Seccion>[] = (
    [
      { id: "analytics", label: "Analytics", href: "/panel" },
      {
        id: "viajes",
        label: "Viajes",
        href: "/viajes",
        extra: totalViajes > 0 ? <span className="fl-capsula__badge">{totalViajes}</span> : undefined,
        ariaLabel: totalViajes > 0 ? `Viajes (${totalViajes})` : undefined,
      },
      {
        id: "en-curso",
        label: "En curso",
        href: activos.length === 1 ? `/viaje-activo?id=${activos[0].id_viaje}` : "/viaje-activo",
        extra: activos.length > 0 ? <span className="fl-capsula__punto" aria-hidden="true" /> : undefined,
        ariaLabel: activos.length > 0 ? `En curso (${activos.length})` : undefined,
      },
      { id: "series", label: "Series", href: "/series" },
      { id: "lugares", label: "Lugares", href: "/lugares" },
      { id: "facturacion", label: "Facturación", href: "/facturacion" },
      { id: "choferes", label: "Choferes", href: "/choferes" },
      { id: "equipo", label: "Equipo", href: "/equipo" },
    ] satisfies ItemCapsula<Seccion>[]
  ).filter((it) => visible(it.id));

  const iniciales = `${nombre[0] ?? ""}${apellido[0] ?? ""}`.toUpperCase();
  const activo = seccionDeRuta(pathname);
  const celular = useCelular();
  const barraVieja = celular ? barraDeRuta(pathname) : null;
  const hrefEnCurso = activos.length === 1 ? `/viaje-activo?id=${activos[0].id_viaje}` : "/viaje-activo";

  return (
    <div className={`fl fl-app${celular ? " is-celular" : ""}`}>
      <header className="fl-enc">
        <div className="fl-enc__fila">
          <Link href="/panel" className="fl-enc__marca" aria-label="Fleter, inicio">
            <Isotipo className="fl-enc__iso" />
            <span className="fl-enc__nombre">
              Fleter<em>.</em>
            </span>
          </Link>
          <div className="fl-enc__centro">
            <Capsula rol="navigation" etiqueta="Principal" items={items} activo={activo} ancho={108} className="fl-enc__menu" />
          </div>
          {puede("GESTIONAR_VIAJES") && (
            <Link href="/pedir-viaje" className="fl-btn fl-btn--principal fl-enc__asignar">
              + Asignar viaje
            </Link>
          )}
          <Link
            href="/perfil"
            className={`fl-enc__avatar${pathname === "/perfil" ? " is-activo" : ""}`}
            aria-label={`Tu perfil: ${nombre} ${apellido}`}
            title="Tu perfil"
          >
            {iniciales}
          </Link>
        </div>
      </header>

      {(suspendida || avisos.length > 0) && (
        <div className="fl-enc__avisos">
          {suspendida && (
            <Aviso tipo="error" titulo="Tu PyME está suspendida">
              {suscripcion?.motivo_suspension === "VENCIMIENTO"
                ? "Venció la prueba o la suscripción. "
                : suscripcion?.motivo_suspension === "CUENTA_ELIMINADA"
                  ? "La cuenta de su dueño se borró. "
                  : ""}
              Podés ver todo, pero no asignar ni editar viajes, crear series ni guardar lugares. Escribinos para
              reactivarla.
            </Aviso>
          )}
          {avisos.map((a) => (
            <Aviso key={a.id} tipo="warn" onCerrar={() => setAvisos((p) => p.filter((x) => x.id !== a.id))}>
              <Link href={`/viajes/${a.id_viaje}`}>{a.texto}</Link>
            </Aviso>
          ))}
        </div>
      )}

      {barraVieja && <BarraArriba titulo={barraVieja.titulo} volver={barraVieja.volver} />}

      <main className={`content fl-app__main${barraVieja ? " cel-viejo" : ""}`}>
        <SesionServidorProvider user={user}>{children}</SesionServidorProvider>
      </main>

      {celular && !esPantallaCompleta(pathname) && (
        <BarraAbajo
          activo={lugarBarraAbajo(pathname)}
          totalViajes={verViajes ? totalViajes : 0}
          hrefEnCurso={hrefEnCurso}
          hayEnCurso={activos.length > 0}
          puedeAsignar={puede("GESTIONAR_VIAJES") && !suspendida}
          verAnalytics={puede("ANALYTICS")}
          verViajes={verViajes}
        />
      )}
    </div>
  );
}

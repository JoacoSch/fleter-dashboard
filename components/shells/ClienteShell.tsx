"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useSocket } from "@/hooks/useSocket";
import { apiPyme } from "@/lib/api-pyme";
import { formatARS, fmtDate } from "@/lib/utils";
import { ESTADO_LABEL_ACTIVO, esEnCurso } from "@/lib/estados";
import { BarChart2, ClipboardList, Truck, FileText, User, LogOut, Users, IdCard, Repeat, MapPin, X } from "lucide-react";
import TemaToggle from "@/components/TemaToggle";
import type { ReactNode } from "react";
import type { SessionUser } from "@/lib/auth-server";
import AppShell from "@/components/shells/AppShell";
import Isotipo from "@/components/Isotipo";
import Aviso from "@/components/Aviso";
import { SesionServidorProvider } from "@/hooks/useSesionServidor";

interface RecentViaje {
  id_viaje: number;
  precio_real?: number | null;
  precio_estimado?: number | null;
  fecha_programada: string;
  estado: string;
  paradas: { orden: number; direccion: string | null }[];
}

const ACTIVE_ESTADO_LABELS: Record<string, string> = {
  ...ESTADO_LABEL_ACTIVO,
  CARGANDO: "Cargando mercadería",
};

export default function ClienteShell({
  user,
  children,
}: {
  user: SessionUser;
  children: ReactNode;
}) {
  // El guard server-side (requireRole) ya garantizó la sesión y el rol antes
  // de renderizar. Usamos `user` (resuelto en el servidor) como identidad
  // estable y `useAuth` solo para empresa (si está) y para cerrar sesión.
  const { profile, logout } = useAuth();
  const nombre = profile?.nombre ?? user.nombre;
  const apellido = profile?.apellido ?? user.apellido;
  const empresa = profile?.organizacion?.nombre ?? user.organizacion?.nombre ?? "";
  const orgId = profile?.organizacion?.id_organizacion ?? user.organizacion?.id_organizacion ?? null;

  const pathname = usePathname();
  const router = useRouter();

  const [recentViajes, setRecentViajes] = useState<RecentViaje[]>([]);
  const [totalViajes, setTotalViajes] = useState(0);
  const [activeViajes, setActiveViajes] = useState<RecentViaje[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  /**
   * El banner de viaje en curso se puede ocultar. Se recuerda para qué viajes se
   * ocultó: si arranca otro, vuelve a aparecer.
   */
  const [bannerOculto, setBannerOculto] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function handler(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [menuOpen]);

  const aplicarViajes = useCallback((data: RecentViaje[]) => {
    setTotalViajes(data.length);
    // "En curso" = físicamente arrancado. Un viaje asignado o confirmado no es un viaje en curso.
    setActiveViajes(data.filter((v) => esEnCurso(v.estado)));
    const sorted = [...data].sort(
      (a, b) => new Date(b.fecha_programada).getTime() - new Date(a.fecha_programada).getTime()
    );
    setRecentViajes(sorted.slice(0, 5));
  }, []);

  useEffect(() => {
    if (orgId == null) return;
    apiPyme.viajes(orgId).then(aplicarViajes).catch(() => {});
  }, [orgId, aplicarViajes]);

  // Tiempo real: la sala `organizacion:{id}` trae los eventos de todos los viajes de la PyME.
  // Ante cualquier cambio se relee la lista (los payloads son parciales).
  const { socket } = useSocket();
  const [avisos, setAvisos] = useState<{ id: number; texto: string; id_viaje: number }[]>([]);

  useEffect(() => {
    if (!socket || orgId == null) return;
    const refrescar = () => void apiPyme.viajes(orgId).then(aplicarViajes).catch(() => {});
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
    // Una serie trae un solo evento con todos sus viajes (no un `viaje:asignado` por cada uno).
    socket.on("serie:asignada", refrescar);
    socket.on("viaje:rechazado", onRechazado);
    socket.on("viaje:cancelado", onCancelado);
    socket.on("viaje:vencido", onVencido);

    return () => {
      for (const ev of eventos) socket.off(ev, refrescar);
      socket.off("serie:asignada", refrescar);
      socket.off("viaje:rechazado", onRechazado);
      socket.off("viaje:cancelado", onCancelado);
      socket.off("viaje:vencido", onVencido);
    };
  }, [socket, orgId, aplicarViajes]);

  const claveActivos = activeViajes.map((v) => v.id_viaje).join(",");

  async function handleLogout() {
    await logout();
    router.push("/login");
  }

  return (
    <AppShell>
      <aside className="sidebar">
        {/* Brand */}
        <div className="brand-header">
          <Isotipo />
          <span className="brand-name">Fleter<em>.</em></span>
        </div>

        {/* CTA */}
        <Link href="/pedir-viaje" className="sidebar__new">
          <span className="sidebar__new-plus">+</span>
          <span className="sidebar__new-label">Pedir un viaje</span>
        </Link>

        {/* Nav */}
        <nav className="sidebar__nav">
          {[
            { href: "/panel",       label: "Analytics",    Icon: BarChart2,     suffix: undefined as string | undefined, disabled: false },
            { href: "/viajes",      label: "Viajes",       Icon: ClipboardList, suffix: undefined as string | undefined, disabled: false },
            {
              href: activeViajes.length === 1
                ? `/viaje-activo?id=${activeViajes[0].id_viaje}`
                : "/viaje-activo",
              label: "En curso",
              Icon: Truck,
              suffix: activeViajes.length === 0 ? "Ninguno" as string | undefined : undefined,
              disabled: activeViajes.length === 0,
            },
            { href: "/series",      label: "Series",       Icon: Repeat,        suffix: undefined as string | undefined, disabled: false },
            { href: "/lugares",     label: "Lugares",      Icon: MapPin,        suffix: undefined as string | undefined, disabled: false },
            { href: "/facturacion", label: "Facturación",  Icon: FileText,      suffix: undefined as string | undefined, disabled: false },
            { href: "/choferes",    label: "Choferes",     Icon: IdCard,        suffix: undefined as string | undefined, disabled: false },
            { href: "/equipo",      label: "Equipo",       Icon: Users,         suffix: undefined as string | undefined, disabled: false },
          ].map(({ href, label, Icon, suffix, disabled }) => {
            const isActive =
              pathname === href ||
              (label === "En curso" && pathname === "/viaje-activo") ||
              (href === "/series" && pathname.startsWith("/series/"));
            const showBadge = href === "/viajes" && totalViajes > 0;
            if (disabled) {
              return (
                <span key={label} className="nav-item nav-item--disabled">
                  <Icon size={16} className="nav-item__icon" />
                  <span className="nav-item__label">{label}</span>
                  <span className="nav-item__suffix">{suffix}</span>
                </span>
              );
            }
            return (
              <Link key={label} href={href} className={`nav-item${isActive ? " is-active" : ""}`}>
                <Icon size={16} className="nav-item__icon" />
                <span className="nav-item__label">{label}</span>
                {showBadge && <span className="nav-item__badge">{totalViajes}</span>}
                {label === "En curso" && activeViajes.length > 0 && (
                  <span className="nav-item__live-dot" />
                )}
                {suffix && !showBadge && <span className="nav-item__suffix">{suffix}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Viajes recientes */}
        {recentViajes.length > 0 && (
          <div className="sidebar__recent">
            <p className="sidebar__recent-title">Viajes recientes</p>
            {recentViajes.map((v) => {
              const destino =
                v.paradas.length > 0
                  ? v.paradas.reduce((max, p) => (p.orden > max.orden ? p : max), v.paradas[0])?.direccion
                  : "—";
              const precio = v.precio_real ?? v.precio_estimado;
              const fecha = fmtDate(v.fecha_programada);
              return (
                <Link key={v.id_viaje} href={`/viajes/${v.id_viaje}`} className="sidebar__recent-item">
                  <span className="sidebar__recent-dest">{destino}</span>
                  <span className="sidebar__recent-meta">
                    {fecha} · {precio != null ? formatARS(precio) : "—"}
                  </span>
                </Link>
              );
            })}
          </div>
        )}

        {/* User card */}
        <div ref={menuRef} className="sidebar__profile-section">
          {menuOpen && (
            <div className="sidebar__user-menu">
              <Link
                href="/perfil"
                className="sidebar__user-menu-item"
                onClick={() => setMenuOpen(false)}
              >
                <User size={14} />
                Mi perfil
              </Link>
              <div className="sidebar__user-menu-sep" />
              <TemaToggle />
              <div className="sidebar__user-menu-sep" />
              <button
                type="button"
                className="sidebar__user-menu-item sidebar__user-menu-item--danger"
                onClick={handleLogout}
              >
                <LogOut size={14} />
                Cerrar sesión
              </button>
            </div>
          )}
          <button
            type="button"
            className="sidebar__user sidebar__user--btn"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <div className="sidebar__user-avatar">
              {`${nombre[0]}${apellido[0]}`}
            </div>
            <div className="sidebar__user-info">
              <p className="sidebar__user-name">{nombre} {apellido}</p>
              {/*
                El nombre de la empresa sale del perfil de Firebase (cliente),
                no de la sesión del server: `GET /api/auth/me` no lo devuelve.
                El server renderiza vacío y el cliente lo completa, así que la
                diferencia en la hidratación es esperada — sin esto React tira
                un error de hidratación y regenera todo el árbol.
              */}
              <p className="sidebar__user-empresa" suppressHydrationWarning>{empresa}</p>
            </div>
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          {/* Client-only, igual que en el sidebar: ver comentario de arriba. */}
          <p className="topbar__company" suppressHydrationWarning>{empresa}</p>
        </header>
        {avisos.length > 0 && (
          <div className="shell-avisos">
            {avisos.map((a) => (
              <Aviso key={a.id} tipo="warn" onCerrar={() => setAvisos((p) => p.filter((x) => x.id !== a.id))}>
                <Link href={`/viajes/${a.id_viaje}`}>{a.texto}</Link>
              </Aviso>
            ))}
          </div>
        )}
        {activeViajes.length > 0 && bannerOculto !== claveActivos && (
          <div className="active-trip-banner__wrap">
          <Link
            href={
              activeViajes.length === 1
                ? `/viaje-activo?id=${activeViajes[0].id_viaje}`
                : "/viaje-activo"
            }
            className="active-trip-banner"
          >
            <span className="active-trip-banner__dot" />
            <span className="active-trip-banner__text">
              {activeViajes.length === 1 ? (
                <>
                  <strong>Viaje en curso</strong>
                  {" · "}
                  {ACTIVE_ESTADO_LABELS[activeViajes[0].estado] ?? activeViajes[0].estado.replace(/_/g, " ")}
                  {activeViajes[0].paradas.length > 0 && (
                    <> · Destino: {activeViajes[0].paradas.reduce((m, p) => p.orden > m.orden ? p : m, activeViajes[0].paradas[0]).direccion}</>
                  )}
                </>
              ) : (
                <><strong>{activeViajes.length} viajes en curso</strong> · Hacé click para verlos</>
              )}
            </span>
            <span className="active-trip-banner__cta">Ver seguimiento →</span>
          </Link>
          <button
            type="button"
            className="active-trip-banner__cerrar"
            aria-label="Ocultar aviso de viaje en curso"
            onClick={() => setBannerOculto(claveActivos)}
          >
            <X size={14} />
          </button>
          </div>
        )}
        <main className="content">
          <SesionServidorProvider user={user}>{children}</SesionServidorProvider>
        </main>
      </div>
    </AppShell>
  );
}

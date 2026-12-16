import { api } from "./api";
import type {
  Agrupar,
  AnalyticsPyme,
  HistorialPermisos,
  Permiso,
  PermisosActualizados,
  VistaDesvinculacion,
  CanjeChofer,
  CanjeCliente,
  Chofer,
  EdicionViajePyme,
  EstimacionPrecio,
  EstimarPrecioBody,
  FinalizarViajeRespuesta,
  NuevoViajePyme,
  PrecioPagadoBody,
  PrecioPagadoPendientes,
  PrecioPagadoRespuesta,
  GrupoViajeChofer,
  GrupoViajePyme,
  InvitacionCreada,
  InvitacionPendiente,
  EstadoSerie,
  Lugar,
  LugarNuevo,
  Miembro,
  Organizacion,
  OrganizacionDeChofer,
  ResultadoDesvinculacion,
  Serie,
  SerieCreada,
  SerieDetalle,
  SerieNueva,
  TipoInvitacion,
  ViajePyme,
} from "./types-pyme";

/** Cliente tipado del modelo nuevo. Cada función es un endpoint del contrato. */
export const apiPyme = {
  crearOrganizacion: (b: { nombre: string; cuit: string; razon_social?: string; direccion?: string }) =>
    api.post<Organizacion>("/api/organizaciones", b),
  organizacion: (id: number) => api.get<Organizacion>(`/api/organizaciones/${id}`),
  editarOrganizacion: (
    id: number,
    b: Partial<Pick<Organizacion, "nombre" | "cuit" | "razon_social" | "direccion" | "factura_a_por_defecto">>
  ) =>
    api.put<Organizacion>(`/api/organizaciones/${id}`, b),
  miembros: (id: number) => api.get<Miembro[]>(`/api/organizaciones/${id}/miembros`),
  /** Reemplaza los permisos del miembro por la lista **completa** que se manda. Solo el dueño. */
  editarPermisos: (id: number, idUsuario: number, permisos: Permiso[]) =>
    api.put<PermisosActualizados>(`/api/organizaciones/${id}/miembros/${idUsuario}/permisos`, { permisos }),
  /** Transfiere la propiedad a otro miembro activo. Solo el dueño; el front pide confirmación antes. */
  transferir: (id: number, idUsuario: number) =>
    api.post<{ mensaje: string; id_organizacion: number; id_dueno: number; dueno_anterior: number }>(
      `/api/organizaciones/${id}/transferir`,
      { id_usuario: idUsuario }
    ),
  historialPermisos: (id: number, page = 1, limit = 20) =>
    api.get<HistorialPermisos>(`/api/organizaciones/${id}/permisos/historial?page=${page}&limit=${limit}`),
  /** Sin `desde`: "Todo" (desde la creación de la PyME). */
  analytics: (id: number, q: { desde?: string; hasta?: string; agrupar?: Agrupar }) => {
    const p = new URLSearchParams();
    if (q.desde) p.set("desde", q.desde);
    if (q.hasta) p.set("hasta", q.hasta);
    if (q.agrupar) p.set("agrupar", q.agrupar);
    return api.get<AnalyticsPyme>(`/api/organizaciones/${id}/analytics?${p.toString()}`);
  },
  eliminarMiembro: (id: number, idUsuario: number) =>
    api.delete<{ mensaje: string; id_usuario: number }>(`/api/organizaciones/${id}/miembros/${idUsuario}`),
  salir: (id: number) =>
    api.post<{ mensaje: string; id_organizacion: number }>(`/api/organizaciones/${id}/salir`, {}),
  invitaciones: (id: number) => api.get<InvitacionPendiente[]>(`/api/organizaciones/${id}/invitaciones`),
  /** `permisos` solo en las de MIEMBRO (sin mandarlo: VER_VIAJES + ANALYTICS). */
  crearInvitacion: (id: number, tipo: TipoInvitacion, permisos?: Permiso[]) =>
    api.post<InvitacionCreada>(
      `/api/organizaciones/${id}/invitaciones`,
      tipo === "MIEMBRO" && permisos ? { tipo, permisos } : { tipo }
    ),
  revocarInvitacion: (id: number, idInv: number) =>
    api.delete<{ mensaje: string; id_invitacion: number }>(`/api/organizaciones/${id}/invitaciones/${idInv}`),
  canjear: (codigo: string) =>
    api.post<CanjeCliente | CanjeChofer>("/api/invitaciones/canjear", { codigo }),
  choferes: (id: number) => api.get<Chofer[]>(`/api/organizaciones/${id}/choferes`),
  /** Vista previa: qué se cancela y si hay un viaje en curso (con uno, desvincular da 409). */
  vistaDesvinculacion: (id: number, idConductor: number) =>
    api.get<VistaDesvinculacion>(`/api/organizaciones/${id}/choferes/${idConductor}/desvinculacion`),
  desvincularChofer: (id: number, idConductor: number) =>
    api.delete<ResultadoDesvinculacion & { id_conductor: number }>(
      `/api/organizaciones/${id}/choferes/${idConductor}`
    ),
  viajes: (id: number, filtro?: { grupo?: GrupoViajePyme; estado?: string }) => {
    const q = new URLSearchParams();
    if (filtro?.grupo) q.set("grupo", filtro.grupo);
    else if (filtro?.estado) q.set("estado", filtro.estado);
    const qs = q.toString();
    return api.get<ViajePyme[]>(`/api/organizaciones/${id}/viajes${qs ? `?${qs}` : ""}`);
  },
  crearViaje: (id: number, b: NuevoViajePyme) => api.post<ViajePyme>(`/api/organizaciones/${id}/viajes`, b),
  viaje: (id: number, idViaje: number) => api.get<ViajePyme>(`/api/organizaciones/${id}/viajes/${idViaje}`),
  editarViaje: (id: number, idViaje: number, b: EdicionViajePyme) =>
    api.put<ViajePyme>(`/api/organizaciones/${id}/viajes/${idViaje}`, b),
  reasignarViaje: (id: number, idViaje: number, idConductor: number) =>
    api.post<ViajePyme>(`/api/organizaciones/${id}/viajes/${idViaje}/reasignar`, { id_conductor: idConductor }),
  cancelarViaje: (id: number, idViaje: number, motivo?: string) =>
    api.post<{ mensaje: string; id_viaje: number; estado: "CANCELADO"; causa_cancelacion: "ORGANIZACION" }>(
      `/api/organizaciones/${id}/viajes/${idViaje}/cancelar`,
      motivo ? { motivo } : {}
    ),
  remito: (id: number, idViaje: number) =>
    api.get<{ remito_url: string }>(`/api/organizaciones/${id}/viajes/${idViaje}/remito`),
  /** Tarea 5: la PyME cierra un viaje cuyo chofer no tocó "Salir" (si `cierre.cierre_manual_habilitado`). */
  finalizarViaje: (id: number, idViaje: number) =>
    api.post<FinalizarViajeRespuesta>(`/api/organizaciones/${id}/viajes/${idViaje}/finalizar`, {}),

  // Precio v2
  /** Cotiza sin crear nada. Comparte el rate limit de rutas con crear y editar. */
  estimarPrecio: (id: number, b: EstimarPrecioBody) =>
    api.post<EstimacionPrecio>(`/api/organizaciones/${id}/viajes/estimar-precio`, b),
  precioPagado: (id: number, idViaje: number) =>
    api.get<PrecioPagadoRespuesta>(`/api/organizaciones/${id}/viajes/${idViaje}/precio-pagado`),
  cargarPrecioPagado: (id: number, idViaje: number, b: PrecioPagadoBody) =>
    api.put<PrecioPagadoRespuesta>(`/api/organizaciones/${id}/viajes/${idViaje}/precio-pagado`, b),
  preciosPagadosPendientes: (id: number, page = 1, limit = 50) =>
    api.get<PrecioPagadoPendientes>(
      `/api/organizaciones/${id}/viajes/precio-pagado/pendientes?page=${page}&limit=${limit}`
    ),

  // Lugares guardados (Paso 4)
  lugares: (id: number) => api.get<Lugar[]>(`/api/organizaciones/${id}/lugares`),
  crearLugar: (id: number, b: LugarNuevo) => api.post<Lugar>(`/api/organizaciones/${id}/lugares`, b),
  editarLugar: (id: number, idLugar: number, b: Partial<LugarNuevo>) =>
    api.put<Lugar>(`/api/organizaciones/${id}/lugares/${idLugar}`, b),
  borrarLugar: (id: number, idLugar: number) =>
    api.delete<{ mensaje: string; id_lugar: number }>(`/api/organizaciones/${id}/lugares/${idLugar}`),

  // Series de viajes (Paso 4)
  series: (id: number, estado?: EstadoSerie) =>
    api.get<Serie[]>(`/api/organizaciones/${id}/series${estado ? `?estado=${estado}` : ""}`),
  crearSerie: (id: number, b: SerieNueva) => api.post<SerieCreada>(`/api/organizaciones/${id}/series`, b),
  serie: (id: number, idSerie: number) => api.get<SerieDetalle>(`/api/organizaciones/${id}/series/${idSerie}`),
  cancelarSerie: (id: number, idSerie: number) =>
    api.post<{ mensaje: string; id_serie: number; estado: "CANCELADA"; fecha_baja: string }>(
      `/api/organizaciones/${id}/series/${idSerie}/cancelar`,
      {}
    ),
  desvincularmeDe: (idOrg: number) =>
    api.delete<ResultadoDesvinculacion & { id_organizacion: number }>(
      `/api/choferes/mis-organizaciones/${idOrg}`
    ),
  viajesChofer: (grupo?: GrupoViajeChofer) =>
    api.get<ViajePyme[]>(`/api/choferes/viajes${grupo ? `?grupo=${grupo}` : ""}`),
  viajeChofer: (id: number) => api.get<ViajePyme>(`/api/choferes/viajes/${id}`),
  confirmarViaje: (id: number, idVehiculo: number) =>
    api.post<{ mensaje: string; id_viaje: number; estado: "CONFIRMADO" }>(`/api/choferes/viajes/${id}/confirmar`, {
      id_vehiculo: idVehiculo,
    }),
  rechazarViaje: (id: number) =>
    api.post<{ mensaje: string; id_viaje: number; estado: "RECHAZADO" }>(`/api/choferes/viajes/${id}/rechazar`, {}),
  cancelarViajeChofer: (id: number) =>
    api.post<{ mensaje: string; id_viaje: number; estado: "CANCELADO" }>(`/api/choferes/viajes/${id}/cancelar`, {}),
  misOrganizacionesChofer: () => api.get<OrganizacionDeChofer[]>("/api/choferes/mis-organizaciones"),
};

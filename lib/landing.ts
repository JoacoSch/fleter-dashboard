/**
 * Contenido de la landing pública (`/`). Todo el copy que depende del estado del
 * producto vive acá, para poder actualizarlo sin tocar componentes.
 *
 * `pronto: true` muestra la etiqueta "Próximamente". Cuando la función exista de
 * verdad, se pasa a `false` (o se borra la clave). Ver `docs/landing-pendientes.md`.
 */

export const SITE_URL = "https://fleter.com.ar";

export type Item = { titulo: string; texto: string; pronto?: boolean };

export const ANTES_CON: { pregunta: string; hoy: string; con: string; pronto?: boolean }[] = [
  {
    pregunta: "¿Dónde está el camión?",
    hoy: "Llamás al chofer. Dos veces.",
    con: "Lo ves en el mapa, en vivo, con la hora estimada de llegada.",
  },
  {
    pregunta: "¿Se entregó?",
    hoy: "Esperás que el remito vuelva a la oficina.",
    con: "El chofer confirma la entrega desde el destino, con ubicación y hora, y saca una foto del remito firmado.",
    pronto: true,
  },
  {
    pregunta: "¿Cuánto le debo?",
    hoy: "Sumás la planilla a fin de mes.",
    con: "Todos los viajes de cada chofer juntos, cada uno con su comprobante, liquidados a tu manera.",
    pronto: true,
  },
  {
    pregunta: "¿Qué hicimos en marzo?",
    hoy: "Buscás en el chat y en tres planillas.",
    con: "Filtrás tus viajes por fecha, estado o chofer, y los exportás.",
    pronto: true,
  },
];

export const PASOS: Item[] = [
  { titulo: "Pedí", texto: "Origen, paradas y destino. Si el viaje se repite, lo programás una vez." },
  { titulo: "Asigná", texto: "Elegís a tu chofer y el viaje le llega al celular, con la ruta y las indicaciones." },
  { titulo: "Seguí", texto: "Cada viaje en el mapa, con la hora real de cada paso." },
  { titulo: "Entregado", texto: "El chofer confirma en el destino y el comprobante en PDF se genera solo." },
];

export const PRODUCTO: (Item & { puntos: string[] })[] = [
  {
    titulo: "Tu operación, de un vistazo.",
    texto: "Viajes, gasto y entregas en un panel que se actualiza solo.",
    puntos: ["Viajes en curso, en vivo", "Gasto por día, semana o mes", "Puntualidad y costo promedio"],
  },
  {
    titulo: "Todo el viaje, en el bolsillo.",
    texto: "Tu chofer recibe el viaje, avisa cada paso con un toque y confirma la entrega.",
    puntos: ["Aviso al instante", "Estados con un toque", "Ubicación y hora en cada entrega"],
  },
  {
    titulo: "Liquidale a tu flota a tu manera.",
    texto: "Cada empresa le paga a su flota distinto. A los primeros clientes la liquidación se la armamos con ellos.",
    puntos: ["Todos los viajes de cada chofer, juntos", "Cada viaje con su comprobante", "Por viaje, quincena, mes o kilómetro"],
    pronto: true,
  },
];

export const FUNCIONES: Item[] = [
  { titulo: "Seguimiento en vivo", texto: "Sabés dónde está cada viaje, sin llamar a nadie." },
  { titulo: "Comprobante en PDF", texto: "Se genera solo al terminar cada viaje." },
  { titulo: "Viajes que se repiten", texto: "Programás una serie y los viajes se crean solos." },
  { titulo: "Lugares guardados", texto: "Tus depósitos y direcciones frecuentes, a un clic." },
  { titulo: "Estimado contra real", texto: "Distancia, tiempo y llegada: lo planeado contra lo que pasó." },
  { titulo: "Tus choferes y tu equipo", texto: "Choferes con un código de invitación; tu equipo, con sus permisos." },
  { titulo: "Foto del remito", texto: "El remito firmado queda guardado en el viaje, con ubicación y hora.", pronto: true },
  { titulo: "Peso y pallets", texto: "La carga de cada viaje, con su peso y cantidad de pallets.", pronto: true },
];

export const EMPEZAR: Item[] = [
  { titulo: "Charla", texto: "Conocemos tu operación y cómo le pagás hoy a tu flota." },
  { titulo: "Configuración", texto: "Dejamos Fleter armado para tu empresa: tus lugares y tu equipo." },
  { titulo: "Tus choferes", texto: "Se suman a la app con un código de invitación." },
  { titulo: "Primer viaje", texto: "Y el papel no vuelve más." },
];

/** Vacío = la sección "Quiénes somos" no se muestra. */
export const EQUIPO: { nombre: string; rol: string; linea: string; foto?: string }[] = [];
export const EQUIPO_INTRO = "";

/**
 * Preguntas frecuentes. "¿Cuánto cuesta?" no va hasta que el modelo de precio
 * esté definido (`OPEN.md` → D2).
 */
export const FAQ: { pregunta: string; respuesta: string }[] = [
  {
    pregunta: "¿Mis choferes tienen que cambiar cómo trabajan?",
    respuesta:
      "Casi nada. Reciben el viaje en el celular, avisan cada paso con un toque y confirman la entrega. Lo demás lo hace Fleter.",
  },
  {
    pregunta: "¿Y si un chofer no usa apps?",
    respuesta: "Se suma con un código y lo que tiene que hacer es muy poco. En la charla vemos cómo sumar a cada uno.",
  },
  {
    pregunta: "¿Sirve si trabajo con 2 o 3 choferes?",
    respuesta: "Sí. Fleter se arma a la medida de tu operación, chica o grande.",
  },
  {
    pregunta: "¿Cómo se arma la liquidación de mi flota?",
    respuesta:
      "En la charla vemos cómo le pagás hoy: por viaje, por quincena, por mes o por kilómetro. A los primeros clientes se la configuramos nosotros.",
  },
  {
    pregunta: "¿Puedo seguir usando remitos de papel?",
    respuesta: "Sí. El remito sigue siendo el respaldo de cada entrega, y cada viaje termina con su comprobante en PDF.",
  },
];

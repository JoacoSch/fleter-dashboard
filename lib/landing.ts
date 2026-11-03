/**
 * Contenido de la landing pública (`/`). Todo el copy que depende del estado del
 * producto vive acá, para poder actualizarlo sin tocar componentes.
 *
 * Regla (01-11): sólo se muestra lo que el producto ya hace. Nada de
 * "Próximamente": cuando una función exista, se agrega. Lo que falta está en
 * `docs/landing-pendientes.md`.
 */

export const SITE_URL = "https://fleter.com.ar";

export type Item = { titulo: string; texto: string };

export const ANTES_CON: { pregunta: string; hoy: string; con: string }[] = [
  {
    pregunta: "¿Dónde está el camión?",
    hoy: "Llamás al chofer. Dos veces.",
    con: "Lo ves en el mapa, en vivo, con la hora estimada de llegada.",
  },
  {
    pregunta: "¿Se entregó?",
    hoy: "Esperás que el remito vuelva a la oficina.",
    con: "El chofer confirma la entrega desde el destino y queda registrada con ubicación y hora.",
  },
  {
    pregunta: "¿Cuánto le debo?",
    hoy: "Sumás la planilla a fin de mes.",
    con: "Los viajes del mes en un solo lugar, cada uno con su comprobante en PDF.",
  },
  {
    pregunta: "¿Qué hicimos en marzo?",
    hoy: "Buscás en el chat y en tres planillas.",
    con: "Buscás tus viajes por fecha, estado o chofer, en segundos.",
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
    titulo: "Cada viaje, documentado.",
    texto: "Al terminar un viaje queda todo guardado: quién lo hizo, cuándo y dónde se entregó.",
    puntos: ["Comprobante en PDF automático", "Comprobantes agrupados por mes", "Historial completo de cada viaje"],
  },
];

export const FUNCIONES: Item[] = [
  { titulo: "Seguimiento en vivo", texto: "Sabés dónde está cada viaje, sin llamar a nadie." },
  { titulo: "Comprobante en PDF", texto: "Se genera solo al terminar cada viaje." },
  { titulo: "Viajes que se repiten", texto: "Programás una serie y los viajes se crean solos." },
  { titulo: "Lugares guardados", texto: "Tus depósitos y direcciones frecuentes, a un clic." },
  { titulo: "Estimado contra real", texto: "Distancia, tiempo y llegada: lo planeado contra lo que pasó." },
  { titulo: "Tus choferes y tu equipo", texto: "Choferes con un código de invitación; tu equipo, con sus permisos." },
];

export const EMPEZAR: Item[] = [
  { titulo: "Charla", texto: "Conocemos tu operación y cómo le pagás hoy a tus fleteros." },
  { titulo: "Configuración", texto: "Dejamos Fleter armado para tu empresa: tus lugares y tu equipo." },
  { titulo: "Tus choferes", texto: "Se suman a la app con un código de invitación." },
  { titulo: "Primer viaje", texto: "Y el papel no vuelve más." },
];

/**
 * Programa de primeros clientes (03-11): primera versión, 10 empresas, 2 meses
 * gratis a cambio de feedback. Si cambian los cupos o los meses, se cambian acá.
 */
export const PROGRAMA = {
  cupos: 10,
  mesesGratis: 2,
  puntos: [
    { titulo: "Gratis los primeros 2 meses", texto: "Usás Fleter en tus viajes reales sin pagar nada." },
    {
      titulo: "Directo con el equipo",
      texto: "Lo configuramos juntos y te armamos la liquidación de tus fleteros.",
    },
    { titulo: "Definís lo que viene", texto: "Lo que nos pidan los primeros clientes es lo próximo que construimos." },
  ],
  aCambio: "A cambio: usarlo en tu día a día y una charla corta cada 15 días para contarnos qué funciona y qué no.",
  despues:
    "Después de los 2 meses, si te sirve, seguís con un precio especial para los primeros clientes. Si no, lo dejás, sin costo.",
};

/** Vacío = la sección "Quiénes somos" no se muestra. */
export const EQUIPO: { nombre: string; rol: string; linea: string; foto?: string }[] = [];
export const EQUIPO_INTRO = "";

/**
 * Preguntas frecuentes. "¿Cuánto cuesta?" habla del programa de primeros clientes,
 * sin cifras: el precio sigue abierto (`OPEN.md` → D2).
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
    pregunta: "¿Cómo se arma la liquidación de mis fleteros?",
    respuesta:
      "En la charla vemos cómo le pagás hoy: por viaje, por quincena, por mes o por kilómetro. A los primeros clientes se la configuramos nosotros.",
  },
  {
    pregunta: "¿Puedo seguir usando remitos de papel?",
    respuesta: "Sí. El remito sigue siendo el respaldo de cada entrega, y cada viaje termina con su comprobante en PDF.",
  },
  {
    pregunta: "¿Cuánto cuesta?",
    respuesta:
      "Fleter está en su primera versión y las primeras 10 empresas lo usan gratis los primeros 2 meses. Después, si les sirve, siguen con un precio especial para los primeros clientes; si no, lo dejan, sin costo.",
  },
];

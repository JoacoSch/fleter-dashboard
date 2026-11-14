#!/usr/bin/env node
/**
 * Recorre contra staging un viaje de PyME de punta a punta, simulando la
 * ubicación del chofer, y verifica el cambio del Paso 3: confirmar la última
 * parada ya NO finaliza el viaje; lo finaliza "salir" de la última
 * (POST /api/choferes/viajes/:id/salir).
 *
 * No necesita token ni front: crea sus propias cuentas (una PyME y un chofer)
 * con emails `sim+...@fleter.test`, saca el token de Firebase por REST y hace
 * todo con fetch + socket.io.
 *
 * Uso:
 *   node scripts/sim-finalizar-viaje.mjs
 *   FLETER_API=http://localhost:3001 node scripts/sim-finalizar-viaje.mjs
 *
 * Lee NEXT_PUBLIC_FIREBASE_API_KEY de .env.local (o del entorno).
 *
 * Tarda ~1-2 minutos: el viaje tiene que crearse con 60 min de anticipación y
 * la ventana de inicio abre 60 min antes, así que se espera a que abra.
 */

import { readFileSync } from "node:fs";
import { io } from "socket.io-client";

const BASE = process.env.FLETER_API ?? "https://nombre-proyecto-back-staging.up.railway.app";
const FIREBASE_KEY = process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? leerEnvLocal("NEXT_PUBLIC_FIREBASE_API_KEY");

if (!FIREBASE_KEY) {
  console.error("Falta NEXT_PUBLIC_FIREBASE_API_KEY (en el entorno o en .env.local).");
  process.exit(1);
}

const ok = (s) => `\x1b[32m${s}\x1b[0m`;
const bad = (s) => `\x1b[31m${s}\x1b[0m`;
const dim = (s) => `\x1b[2m${s}\x1b[0m`;
const bold = (s) => `\x1b[1m${s}\x1b[0m`;

let fallos = 0;
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

function leerEnvLocal(clave) {
  try {
    const linea = readFileSync(".env.local", "utf8").split("\n").find((l) => l.startsWith(`${clave}=`));
    return linea?.slice(clave.length + 1).trim().replace(/^["']|["']$/g, "");
  } catch {
    return undefined;
  }
}

function check(titulo, condicion, detalle = "") {
  if (condicion) console.log(`  ${ok("OK  ")} ${titulo}`);
  else {
    console.log(`  ${bad("FALLA")} ${titulo} ${detalle ? dim(detalle) : ""}`);
    fallos++;
  }
}

async function api(token, metodo, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: metodo,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  console.log(dim(`    ${metodo} ${path} → ${res.status} ${JSON.stringify(data)?.slice(0, 160)}`));
  return { status: res.status, data };
}

/** Falla y corta: sin esto el resto del recorrido no tiene sentido. */
function exigir(r, status, que) {
  if (r.status !== status) {
    console.error(bad(`\nNo se pudo ${que}: esperaba ${status}, vino ${r.status}`), r.data);
    process.exit(1);
  }
  return r.data;
}

// ---- datos de prueba ----

const sufijo = `${Date.now()}`.slice(-8);
const azar = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join("");

/** CUIT con dígito verificador válido (el backend lo valida). */
function cuitValido() {
  const pesos = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
  for (;;) {
    const base = `30${azar(8)}`;
    const resto = base.split("").reduce((s, d, i) => s + Number(d) * pesos[i], 0) % 11;
    const dv = resto === 0 ? 0 : 11 - resto;
    if (dv !== 10) return `${base}${dv}`;
  }
}

// Plaza de Mayo → Obelisco → Recoleta
const PARADAS = [
  { lat: -34.6083, lng: -58.3712, direccion: "Plaza de Mayo, CABA" },
  { lat: -34.6037, lng: -58.3816, direccion: "Obelisco, CABA" },
  { lat: -34.5875, lng: -58.3974, direccion: "Recoleta, CABA" },
];

/** ~20 m al norte: dentro del radio de 50 m, pero no exactamente encima. */
const cerca = (p) => ({ lat: p.lat + 0.00018, lng: p.lng });
/** ~1,1 km al norte: fuera del radio. */
const lejos = (p) => ({ lat: p.lat + 0.01, lng: p.lng });

async function crearCuenta(tipo) {
  const email = `sim+${tipo}-${sufijo}@fleter.test`;
  const contrasena = `Sim-${sufijo}`;
  const body = {
    nombre: tipo === "pyme" ? "Pyme" : "Chofer",
    apellido: `Sim ${sufijo}`,
    dni: azar(8),
    email,
    contrasena,
  };
  const ruta = tipo === "pyme" ? "/api/auth/registro-cliente" : "/api/auth/registro-conductor";
  if (tipo === "chofer") {
    body.nro_licencia = `LIC${sufijo}`;
    body.licencia_vencimiento = "2030-12-31T00:00:00.000Z";
  }
  exigir(await api(null, "POST", ruta, body), 201, `registrar ${tipo}`);

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: contrasena, returnSecureToken: true }),
    },
  );
  const data = await res.json();
  if (!data.idToken) {
    console.error(bad(`No se pudo loguear ${email} en Firebase`), data);
    process.exit(1);
  }
  console.log(dim(`    ${tipo}: ${email} / ${contrasena}`));
  return data.idToken;
}

function conectar(token, nombre, eventos) {
  return new Promise((resolve) => {
    const socket = io(BASE, { auth: { token: `Bearer ${token}` }, transports: ["websocket"] });
    socket.onAny((evento, data) => eventos.push({ evento, data }));
    socket.on("connect", () => resolve(socket));
    socket.on("connect_error", (e) => {
      console.log(bad(`  socket ${nombre}: ${e.message}`));
      resolve(socket);
    });
  });
}

/** Simula el GPS del chofer: N pings en línea recta de `a` a `b`. */
async function manejar(socket, idViaje, a, b, pasos = 6) {
  for (let i = 1; i <= pasos; i++) {
    const t = i / pasos;
    socket.emit("conductor:ubicacion", {
      id_viaje: idViaje,
      lat: a.lat + (b.lat - a.lat) * t,
      lng: a.lng + (b.lng - a.lng) * t,
      timestamp: Date.now(),
    });
    await esperar(700);
  }
}

const main = async () => {
  console.log(`Base: ${BASE}`);
  const salud = await fetch(`${BASE}/health`).then((r) => r.json());
  console.log(`Salud: ${salud.status} ${dim(JSON.stringify(salud.capacidades))}`);

  // ---- 1. Armado: PyME, chofer vinculado, vehículo, viaje ----
  console.log(bold("\n1. Armado"));
  const tPyme = await crearCuenta("pyme");
  const tChofer = await crearCuenta("chofer");

  const org = exigir(
    await api(tPyme, "POST", "/api/organizaciones", { nombre: `PyME Sim ${sufijo}`, cuit: cuitValido() }),
    201,
    "crear la PyME",
  );
  const inv = exigir(
    await api(tPyme, "POST", `/api/organizaciones/${org.id_organizacion}/invitaciones`, { tipo: "CHOFER" }),
    201,
    "generar el código de chofer",
  );
  exigir(await api(tChofer, "POST", "/api/invitaciones/canjear", { codigo: inv.codigo }), 200, "canjear el código");

  const vehiculo = exigir(
    await api(tChofer, "POST", "/api/conductores/mis-vehiculos", {
      patente: `SM${sufijo.slice(-5)}`,
      marca: "Fiat",
      modelo: "Fiorino",
      anio: 2022,
      color: "Blanco",
      tipo_vehiculo: "Utilitario",
    }),
    201,
    "registrar el vehículo",
  );

  const choferes = exigir(await api(tPyme, "GET", `/api/organizaciones/${org.id_organizacion}/choferes`), 200, "listar choferes");
  const idConductor = choferes[0].id_conductor;

  // 60 min de anticipación mínima + 30 s; la ventana abre 60 min antes → abre en ~30 s.
  const fecha = new Date(Date.now() + 60 * 60_000 + 30_000).toISOString();
  const viaje = exigir(
    await api(tPyme, "POST", `/api/organizaciones/${org.id_organizacion}/viajes`, {
      id_conductor: idConductor,
      fecha_programada: fecha,
      paradas: PARADAS,
      condiciones_requeridas: [],
      descripcion: "Simulación de finalizar viaje",
    }),
    201,
    "crear el viaje",
  );
  const id = viaje.id_viaje;
  const [p1, p2, p3] = viaje.paradas.sort((a, b) => a.orden - b.orden);
  console.log(`  viaje ${bold(id)} con paradas ${p1.id_parada}, ${p2.id_parada}, ${p3.id_parada}`);

  const eventosPyme = [];
  const eventosChofer = [];
  const sPyme = await conectar(tPyme, "PyME", eventosPyme);
  const sChofer = await conectar(tChofer, "chofer", eventosChofer);

  exigir(await api(tChofer, "POST", `/api/choferes/viajes/${id}/confirmar`, { id_vehiculo: vehiculo.id_vehiculo }), 200, "confirmar el viaje");

  // ---- 2. Iniciar, con ubicación simulada ----
  console.log(bold("\n2. Iniciar en el origen"));
  let r = await api(tChofer, "POST", `/api/choferes/viajes/${id}/iniciar`, lejos(PARADAS[0]));
  check("iniciar a 1 km del origen → 400 con la distancia", r.status === 400 && /m del origen/.test(r.data?.error));

  sChofer.emit("conductor:ubicacion", { id_viaje: id, ...PARADAS[0], timestamp: Date.now() });
  // El error llega por socket; staging a veces tarda más de un segundo.
  const rechazado = () => eventosChofer.some((e) => e.evento === "error" && /no fue iniciado/.test(e.data?.error));
  for (let i = 0; i < 25 && !rechazado(); i++) await esperar(200);
  check('ping GPS antes de iniciar → error "El viaje no fue iniciado"', rechazado());

  for (let intento = 0; intento < 18; intento++) {
    r = await api(tChofer, "POST", `/api/choferes/viajes/${id}/iniciar`, cerca(PARADAS[0]));
    if (r.status !== 400 || !/a partir de/.test(r.data?.error)) break;
    console.log(dim("    la ventana todavía no abrió, espero 10 s…"));
    await esperar(10_000);
  }
  check("iniciar a ~20 m del origen → 200 CARGANDO", r.status === 200 && r.data?.estado === "CARGANDO", JSON.stringify(r.data));
  if (r.status !== 200) process.exit(1);

  // ---- 3. Ciclo por parada ----
  console.log(bold("\n3. Parada 1 → parada 2"));
  r = await api(tChofer, "POST", `/api/viajes/${id}/confirmar-parada`, { id_parada: p2.id_parada, ...PARADAS[1] });
  check('confirmar la 2 sin salir de la 1 → 400 "toca Salir"', r.status === 400 && /Salir/.test(r.data?.error));

  r = await api(tChofer, "POST", `/api/choferes/viajes/${id}/salir`);
  check("salir de la 1 → EN_RUTA, viaje_finalizado false", r.status === 200 && r.data?.estado === "EN_RUTA" && r.data?.viaje_finalizado === false);

  r = await api(tChofer, "POST", `/api/choferes/viajes/${id}/salir`);
  check('salir en EN_RUTA → 400 "No estas en ninguna parada"', r.status === 400 && /ninguna parada/.test(r.data?.error));

  await manejar(sChofer, id, PARADAS[0], PARADAS[1]);

  r = await api(tChofer, "POST", `/api/viajes/${id}/confirmar-parada`, { id_parada: p3.id_parada, ...PARADAS[2] });
  check('confirmar la 3 salteando la 2 → 400 "Primero tenes que confirmar la parada 2"', r.status === 400 && /parada 2/.test(r.data?.error));

  r = await api(tChofer, "POST", `/api/viajes/${id}/confirmar-parada`, { id_parada: p2.id_parada, ...lejos(PARADAS[1]) });
  check('confirmar la 2 a 1 km → 400 "Estas a Xm"', r.status === 400 && /Estas a/.test(r.data?.error));

  r = await api(tChofer, "POST", `/api/viajes/${id}/confirmar-parada`, { id_parada: p2.id_parada, ...cerca(PARADAS[1]) });
  check("confirmar la 2 a ~20 m → DESCARGANDO, viaje_finalizado false", r.status === 200 && r.data?.estado === "DESCARGANDO" && r.data?.viaje_finalizado === false);

  console.log(bold("\n4. Parada 2 → parada 3 (la última)"));
  r = await api(tChofer, "POST", `/api/choferes/viajes/${id}/salir`);
  check("salir de la 2 → EN_RUTA", r.status === 200 && r.data?.estado === "EN_RUTA");

  await manejar(sChofer, id, PARADAS[1], PARADAS[2]);

  r = await api(tChofer, "POST", `/api/viajes/${id}/confirmar-parada`, { id_parada: p3.id_parada, ...cerca(PARADAS[2]) });
  check(
    bold("confirmar la ÚLTIMA → DESCARGANDO y viaje_finalizado false (ya no finaliza)"),
    r.status === 200 && r.data?.estado === "DESCARGANDO" && r.data?.viaje_finalizado === false,
    JSON.stringify(r.data),
  );

  r = await api(tPyme, "GET", `/api/organizaciones/${org.id_organizacion}/viajes/${id}`);
  check("la PyME lo ve en DESCARGANDO, no FINALIZADO", r.data?.estado === "DESCARGANDO", `estado=${r.data?.estado}`);

  r = await api(tChofer, "PATCH", `/api/viajes/${id}/estado`, { estado: "EN_RUTA" });
  check("PATCH /api/viajes/:id/estado en viaje de PyME → 400", r.status === 400);

  // ---- 5. Finalizar ----
  console.log(bold("\n5. Salir de la última = finalizar"));
  r = await api(tChofer, "POST", `/api/choferes/viajes/${id}/salir`);
  const fin = r.data ?? {};
  check(bold("salir de la última → FINALIZADO, viaje_finalizado true"), r.status === 200 && fin.estado === "FINALIZADO" && fin.viaje_finalizado === true, JSON.stringify(fin));
  check("trae precio_real", typeof fin.precio_real === "number");
  check("trae remito_url", typeof fin.remito_url === "string" && fin.remito_url.length > 0);
  check("trae estimado y real", fin.estimado != null && fin.real != null);
  check("real.distancia_km sale del GPS simulado", typeof fin.real?.distancia_km === "number", `real=${JSON.stringify(fin.real)}`);

  r = await api(tChofer, "POST", `/api/choferes/viajes/${id}/salir`);
  check("salir otra vez → 400 o 409 (no finaliza dos veces)", r.status === 400 || r.status === 409);

  r = await api(tChofer, "POST", `/api/viajes/${id}/confirmar-parada`, { id_parada: p3.id_parada, ...cerca(PARADAS[2]) });
  check("confirmar la última de nuevo → 400", r.status === 400);

  const antes = eventosChofer.length;
  sChofer.emit("conductor:ubicacion", { id_viaje: id, ...PARADAS[2], timestamp: Date.now() });
  await esperar(2000);
  check("ping GPS con el viaje finalizado → se ignora sin error", !eventosChofer.slice(antes).some((e) => e.evento === "error"));

  r = await api(tPyme, "GET", `/api/organizaciones/${org.id_organizacion}/viajes/${id}`);
  const det = r.data ?? {};
  check("detalle de la PyME → FINALIZADO", det.estado === "FINALIZADO");
  const paradas = det.paradas ?? [];
  check(
    "las 3 paradas tienen llegada_real y salida_real",
    paradas.length === 3 && paradas.every((p) => p.llegada_real && p.salida_real),
    JSON.stringify(paradas.map((p) => ({ orden: p.orden, llegada: p.llegada_real, salida: p.salida_real }))),
  );

  r = await api(tPyme, "GET", `/api/organizaciones/${org.id_organizacion}/viajes/${id}/remito`);
  check("remito disponible para la PyME", r.status === 200);

  // ---- 6. Sockets que recibió la PyME ----
  console.log(bold("\n6. Eventos que recibió la PyME"));
  const nombres = eventosPyme.map((e) => e.evento);
  console.log(dim(`    ${[...new Set(nombres)].map((n) => `${n}×${nombres.filter((x) => x === n).length}`).join("  ")}`));
  const finalizados = eventosPyme.filter((e) => e.evento === "viaje:finalizado" && e.data?.id_viaje === id);
  check("viaje:finalizado llegó exactamente una vez", finalizados.length === 1, `llegó ${finalizados.length}`);
  check("viaje:finalizado trae estimado, real y paradas", finalizados[0]?.data?.estimado && finalizados[0]?.data?.real && finalizados[0]?.data?.paradas);
  const estados = eventosPyme.filter((e) => e.evento === "viaje:estado_cambiado").map((e) => `${e.data?.estado_anterior}→${e.data?.estado_nuevo}`);
  console.log(dim(`    estado_cambiado: ${estados.join("  ")}`));
  check("viaje:estado_cambiado trae id_parada", eventosPyme.some((e) => e.evento === "viaje:estado_cambiado" && e.data?.id_parada));
  check("hubo mapa:actualizar (el GPS simulado llegó a la PyME)", nombres.includes("mapa:actualizar"));

  sPyme.close();
  sChofer.close();

  console.log(`\nViaje ${id}, PyME ${org.id_organizacion}.`);
  console.log(fallos === 0 ? ok("Todo OK.") : bad(`${fallos} chequeo(s) fallaron.`));
  process.exit(fallos === 0 ? 0 : 1);
};

main().catch((e) => {
  console.error(bad("Error inesperado:"), e);
  process.exit(1);
});

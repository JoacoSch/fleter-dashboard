import { test, expect, type Page } from "@playwright/test";

// Recorre las pantallas de la PyME en modo MOCK y falla si alguna tira errores
// de consola o excepciones sin atrapar. Google Maps no tiene key en MOCK: sus
// avisos se ignoran porque vienen del script de Google, no de la app.
const RUIDO_EXTERNO = /maps\.googleapis|Google Maps|InvalidKeyMapError|ApiProjectMapError|NoApiKeys|favicon/i;

function juntarErrores(page: Page): string[] {
  const errores: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error" && !RUIDO_EXTERNO.test(msg.text())) errores.push(msg.text());
  });
  page.on("pageerror", (err) => errores.push(`pageerror: ${err.message}`));
  return errores;
}

async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Email").fill("joaco@fleter.com");
  await page.getByLabel("Contraseña").fill("cualquier-cosa");
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page).toHaveURL("/panel");
}

const PANTALLAS: { ruta: string; titulo: string | RegExp }[] = [
  { ruta: "/panel", titulo: /^Resumen · / },
  { ruta: "/viajes", titulo: "Viajes" },
  { ruta: "/facturacion", titulo: "Facturación" },
  { ruta: "/pedir-viaje", titulo: "Asignar un viaje" },
  { ruta: "/perfil", titulo: "Perfil" },
];

for (const { ruta, titulo } of PANTALLAS) {
  test(`${ruta} carga sin errores de consola`, async ({ page }) => {
    const errores = juntarErrores(page);
    await login(page);
    await page.goto(ruta);
    await expect(page.getByRole("heading", { name: titulo, exact: typeof titulo === "string" })).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(errores).toEqual([]);
  });
}

test("Viajes → detalle de un viaje", async ({ page }) => {
  const errores = juntarErrores(page);
  await login(page);
  await page.goto("/viajes");

  // Las filas de la lista navegan con onClick (la barra lateral con viajes recientes ya no existe).
  await page.waitForLoadState("networkidle");
  const fila = page.locator(".trip-row:not(.trip-row--header)").first();
  await expect(fila).toBeVisible();
  await fila.click();

  await expect(page).toHaveURL(/\/viajes\/\d+$/);
  await expect(page.getByText("Chofer", { exact: true })).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(errores).toEqual([]);
});

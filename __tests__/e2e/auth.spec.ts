import { test, expect } from "@playwright/test";

// Estos flujos corren en modo MOCK: el login no valida credenciales reales
// (ver hooks/useAuth.tsx) y el dashboard carga métricas desde la rama MOCK
// de lib/mocks-pyme.ts (GET /analytics).

test("login → dashboard: ingresar lleva al dashboard con métricas", async ({ page }) => {
  await page.goto("/login");

  // En MOCK cualquier valor sirve; el formulario igual exige email/password.
  await page.getByLabel("Email").fill("joaco@fleter.com");
  await page.getByLabel("Contraseña").fill("cualquier-cosa");
  await page.getByRole("button", { name: "Ingresar" }).click();

  // Redirect al dashboard del cliente (movido de `/` a `/panel` el 15-09).
  await expect(page).toHaveURL("/panel");
  await expect(page.getByRole("heading", { name: /^Resumen · / })).toBeVisible();

  // Al menos una métrica cargada (KPI del período).
  await expect(page.getByText("Total gastado")).toBeVisible();
});

test("registro de PyME con mail: entra directo a la app, sin pasar por el login", async ({ page }) => {
  await page.goto("/registro");
  await expect(page.getByRole("tab", { name: "Crear cuenta" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("radio", { name: "Tengo una PyME" })).toHaveAttribute("aria-checked", "true");

  await expect(page.getByRole("button", { name: "Registrarme con Google" })).toBeVisible();
  await page.getByLabel("Nombre").fill("Juan");
  await page.getByLabel("Apellido").fill("García");
  await page.getByLabel("DNI").fill("30123456");
  await page.getByLabel("Email").fill("juan@empresa.com");
  await page.getByLabel("Contraseña").fill("contrasena-segura");
  await page.getByRole("button", { name: "Crear cuenta de PyME" }).click();

  await expect(page).toHaveURL("/panel");
  await expect(page.getByRole("heading", { name: /^Resumen · / })).toBeVisible();
});

test("acceso: las pestañas cambian la URL sin navegar y /registro/conductor abre el perfil del chofer", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("tab", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL(/\/registro$/);
  await page.getByRole("radio", { name: "Soy conductor" }).click();
  await expect(page).toHaveURL(/\/registro\?tipo=conductor$/);
  await expect(page.getByRole("button", { name: "Crear cuenta de conductor" })).toBeVisible();

  await page.goto("/registro/conductor");
  await expect(page).toHaveURL(/\/registro\?tipo=conductor$/);
  await expect(page.getByRole("radio", { name: "Soy conductor" })).toHaveAttribute("aria-checked", "true");
});

test("completar registro sin sesión de Firebase manda al login", async ({ page }) => {
  await page.goto("/completar-registro");
  await expect(page).toHaveURL(/\/login$/);
});

test("ruta protegida sin sesión redirige a /login", async ({ page }) => {
  // Contexto nuevo sin cookie de sesión: `proxy.ts` redirige a /login
  // server-side, antes de renderizar el layout.
  await page.goto("/panel");

  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Hola de nuevo" })).toBeVisible();
});

test("la landing es pública, su CTA baja al formulario y lleva al login", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("choferes");

  // Un solo CTA primario, en tres lugares, que baja al formulario de la misma página.
  const charla = page.getByRole("link", { name: "Agendá una charla" });
  await expect(charla).toHaveCount(3);
  for (const link of await charla.all()) {
    await expect(link).toHaveAttribute("href", "/#contacto");
    await expect(link).not.toHaveAttribute("target", "_blank");
  }
  await expect(page.getByRole("button", { name: "Quiero una charla" })).toBeVisible();

  await page.getByRole("link", { name: "Acceder" }).first().click();
  await expect(page).toHaveURL(/\/login$/);
});

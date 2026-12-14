import { test, expect } from "@playwright/test";

// Estos flujos corren en modo MOCK: el login no valida credenciales reales
// (ver hooks/useAuth.tsx) y el dashboard carga métricas desde la rama MOCK
// de /api/analytics/cliente/resumen.

test("login → dashboard: ingresar lleva al dashboard con métricas", async ({ page }) => {
  await page.goto("/login");

  // En MOCK cualquier valor sirve; el formulario igual exige email/password.
  await page.locator("#email").fill("joaco@fleter.com");
  await page.locator("#password").fill("cualquier-cosa");
  await page.getByRole("button", { name: "Ingresar" }).click();

  // Redirect al dashboard del cliente (movido de `/` a `/panel` el 15-09).
  await expect(page).toHaveURL("/panel");

  // Header del dashboard (h2, no el link del sidebar).
  await expect(page.getByRole("heading", { name: "Analytics" })).toBeVisible();

  // Al menos una métrica cargada (KPI del período).
  await expect(page.getByText("Total gastado")).toBeVisible();
});

test("registro de PyME con mail: entra directo a la app, sin pasar por el login", async ({ page }) => {
  await page.goto("/registro");
  await page.getByRole("button", { name: /Soy una PyME/ }).click();

  await expect(page.getByRole("button", { name: "Continuar con Google" })).toBeVisible();
  await page.locator("#nombre").fill("Juan");
  await page.locator("#apellido").fill("García");
  await page.locator("#dni").fill("30123456");
  await page.locator("#email").fill("juan@empresa.com");
  await page.locator("#password").fill("contrasena-segura");
  await page.getByRole("button", { name: "Crear cuenta" }).click();

  await expect(page).toHaveURL("/panel");
  await expect(page.getByRole("heading", { name: "Analytics" })).toBeVisible();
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
  await expect(page.getByRole("heading", { name: "Iniciá sesión" })).toBeVisible();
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

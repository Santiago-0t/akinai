import { expect, test } from "./fixtures.ts";

test.describe("Portada", () => {
  test("navigation: Dashboard first, no Inicio; the brand leads home", async ({ page }) => {
    await page.goto("/clientes");
    const nav = page.getByRole("navigation", { name: "Módulos" });
    await expect(nav.getByRole("link")).toHaveText(["Dashboard", "Clientes", "Productos", "Ventas", "Compras"]);
    await page.getByRole("link", { name: "akinai: qué es y cómo funciona" }).first().click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveAttribute("aria-label", "Tu negocio, en orden.");
  });

  test("says it is free, open to use and fully working, with a link to the code", async ({ page }) => {
    await page.goto("/");
    const sellos = page.getByRole("list", { name: "Sobre akinai" });
    await expect(sellos.getByRole("listitem")).toHaveText(["Gratis", "De uso libre", "Totalmente funcional"]);

    const abierto = page.getByRole("region", { name: "Un proyecto abierto" });
    await expect(abierto).toContainText("totalmente funcional");
    await expect(abierto).toContainText("ejercicio práctico");
    await expect(abierto).toContainText("totalmente gratis y de uso libre para quien lo necesite");
    const codigo = abierto.getByRole("link", { name: /Ver el código en GitHub/ });
    await expect(codigo).toHaveAttribute("href", "https://github.com/Santiago-0t/akinai");
    await expect(codigo).toHaveAttribute("target", "_blank");
  });

  test("the steps carousel moves on by itself and pauses", async ({ page }) => {
    await page.clock.install();
    await page.goto("/");
    const carrusel = page.getByRole("region", { name: "Cómo funciona, paso a paso" });
    const activo = carrusel.locator("ol > li[data-activo]");
    await expect(activo).toHaveAttribute("aria-label", /^Paso 1 de 4/);
    await page.clock.fastForward(5100);
    await expect(activo).toHaveAttribute("aria-label", /^Paso 2 de 4/);
    await carrusel.getByRole("button", { name: "Pausar el carrusel" }).click();
    await page.mouse.move(0, 0);
    await page.clock.fastForward(12000);
    await expect(activo).toHaveAttribute("aria-label", /^Paso 2 de 4/);
    await carrusel.getByRole("button", { name: "Reproducir el carrusel" }).click();
    await page.mouse.move(0, 0);
    await page.clock.fastForward(5100);
    await expect(activo).toHaveAttribute("aria-label", /^Paso 3 de 4/);
  });

  test("the carousel follows a mouse drag, arrows and dots", async ({ page }) => {
    await page.goto("/");
    const carrusel = page.getByRole("region", { name: "Cómo funciona, paso a paso" });
    const activo = carrusel.locator("ol > li[data-activo]");
    await carrusel.scrollIntoViewIfNeeded();
    const box = (await activo.boundingBox())!;
    const y = box.y + box.height / 3;
    await page.mouse.move(box.x + box.width / 2, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 - 250, y, { steps: 10 });
    await page.mouse.up();
    await expect(activo).toHaveAttribute("aria-label", /^Paso 2 de 4/);
    await expect(page).toHaveURL(/\/$/);
    await carrusel.getByRole("button", { name: "Paso anterior" }).click();
    await expect(activo).toHaveAttribute("aria-label", /^Paso 1 de 4/);
    await carrusel.getByRole("button", { name: "Ir al paso 4: Revise su dashboard" }).click();
    await expect(activo).toHaveAttribute("aria-label", /^Paso 4 de 4/);
    await carrusel.getByRole("button", { name: "Paso siguiente" }).click();
    await expect(activo).toHaveAttribute("aria-label", /^Paso 1 de 4/);
  });

  test("footer with the developer's contact, but not on the POS pages", async ({ page }) => {
    await page.goto("/");
    const footer = page.locator("footer");
    await expect(footer).toContainText("Hecho por Santiago.0t");
    await expect(footer.getByRole("link")).toHaveCount(3);
    await expect(footer.getByRole("link", { name: /^GitHub/ })).toHaveAttribute("href", "https://github.com/Santiago-0t");
    await page.goto("/ventas/nueva");
    await expect(page.locator("footer")).toHaveCount(0);
  });

  test("the sakura intro plays on a first visit and can be skipped", async ({ page }) => {
    await page.addInitScript(() => sessionStorage.removeItem("akinai.intro"));
    await page.goto("/");
    const saltar = page.getByRole("button", { name: "Saltar" });
    await expect(saltar).toBeVisible();
    await saltar.click();
    await expect(saltar).toHaveCount(0);
  });

  test("the theme switch applies and remembers dark mode", async ({ page }) => {
    await page.goto("/");
    await page.locator("header").getByRole("button", { name: "Oscuro" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });
});

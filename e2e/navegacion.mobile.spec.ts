import { catalogoIva, cliente, expect, proveedor, test } from "./fixtures.ts";

test.describe("Teléfono", () => {
  test.beforeEach(async ({ seed }) => {
    await seed({ productos: catalogoIva(), clientes: [cliente()], proveedores: [proveedor()] });
  });

  test("the ☰ menu lists the modules and closes on navigation", async ({ page }) => {
    await page.goto("/ventas");
    await page.getByRole("button", { name: "Abrir menú" }).click();
    const menu = page.getByRole("navigation", { name: "Menú de módulos" });
    await expect(menu.getByRole("link")).toHaveText(["帳Dashboard", "客Clientes", "品Productos", "売Ventas", "仕Compras"]);
    await menu.getByRole("link", { name: /Clientes/ }).click();
    await expect(page).toHaveURL(/\/clientes$/);
    await expect(menu).toBeHidden();
  });

  for (const path of ["/", "/dashboard", "/clientes", "/productos", "/ventas", "/ventas/nueva", "/compras", "/compras/nueva", "/login", "/registro", "/recuperar"]) {
    test(`no horizontal scroll on ${path}`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }

  test("the sale ticket is a bottom sheet that opens from its bar", async ({ page }) => {
    await page.goto("/ventas/nueva");
    await page.locator('[data-producto="p1"]').click();
    const barra = page.getByRole("form", { name: "Ticket de venta" }).getByRole("button", { name: /^Ticket/ });
    await expect(barra).toContainText("1 unidad");
    await expect(barra).toContainText("$ 11.900");
    await barra.click();
    await expect(barra).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("form", { name: "Ticket de venta" }).getByRole("button", { name: /^Registrar venta/ })).toBeInViewport();
  });
});

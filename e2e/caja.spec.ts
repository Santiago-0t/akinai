import { catalogoIva, choose, cliente, expect, producto, test } from "./fixtures.ts";

const ticket = (page: import("@playwright/test").Page) => page.getByRole("form", { name: "Ticket de venta" });

test.describe("Nueva venta (caja)", () => {
  test("sells with a line discount, splits the IVA per rate and discounts stock", async ({ page, seed, stored }) => {
    await seed({ productos: catalogoIva(), clientes: [cliente()] });
    await page.goto("/ventas");
    await page.getByRole("link", { name: "Nueva venta" }).click();
    await expect(page).toHaveURL(/\/ventas\/nueva$/);
    await expect(page.locator("#venta-buscar")).toBeFocused();

    for (const id of ["p1", "p2", "p3"]) {
      await page.locator(`[data-producto="${id}"]`).click();
    }
    await page.locator("#venta-cantidad-p1").fill("2");
    await page.locator("#venta-descuento-p1").fill("10");
    await choose(page, "venta-cliente", "c1");

    const submit = ticket(page).getByRole("button", { name: /^Registrar venta/ });
    await expect(submit).toHaveText("Registrar venta · $ 36.920");
    await ticket(page).locator("details summary").click();
    await expect(ticket(page).locator("dl")).toContainText("IVA incluido 19 %$ 3.420 · base $ 18.000");
    await expect(ticket(page).locator("dl")).toContainText("IVA incluido 5 %$ 500 · base $ 10.000");

    await submit.click();
    await expect(page).toHaveURL(/\/ventas$/);
    await expect(page.getByRole("status")).toHaveText("Se registró la venta #1 por $ 36.920.");
    const productos = await stored<{ id: string; stock: number }>("productos");
    expect(productos.map((p) => [p.id, p.stock])).toEqual([["p1", 38], ["p2", 39], ["p3", 8]]);
    const [venta] = await stored<{ clienteNombre: string; descuentoTotal: number }>("ventas");
    expect(venta).toMatchObject({ clienteNombre: "Ferretería El Roble", descuentoTotal: 2380 });
  });

  test("blocks impossible quantities and discounts", async ({ page, seed }) => {
    await seed({ productos: [producto({ stock: 3 }), producto({ id: "p2", codigo: "X", nombre: "Agotado", stock: 0 })] });
    await page.goto("/ventas/nueva");
    await expect(page.locator('[data-producto="p2"]')).toBeDisabled();
    await page.locator('[data-producto="p1"]').click();
    await page.locator("#venta-cantidad-p1").fill("5");
    await expect(page.locator("#venta-cantidad-p1-error")).toHaveText("Solo hay 3 disponibles.");
    await page.locator("#venta-cantidad-p1").fill("1");
    await page.locator("#venta-descuento-p1").fill("150");
    await expect(page.locator("#venta-descuento-p1-error")).toHaveText(
      "El descuento debe ser un número entero entre 0 y 100.",
    );
    await expect(ticket(page).getByRole("button", { name: /^Registrar venta/ })).toBeDisabled();
  });

  test("search + Enter adds the first match and clears the search", async ({ page, seed }) => {
    await seed({ productos: catalogoIva() });
    await page.goto("/ventas/nueva");
    await page.locator("#venta-buscar").fill("arroz");
    await expect(page.locator("[data-producto]")).toHaveCount(1);
    await page.locator("#venta-buscar").press("Enter");
    await expect(page.locator("#venta-cantidad-p2")).toHaveValue("1");
    await expect(page.locator("#venta-buscar")).toHaveValue("");
  });

  test("the page fits the window: only the ticket lines scroll", async ({ page, seed }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    const productos = Array.from({ length: 12 }, (_, i) =>
      producto({ id: `p${i}`, codigo: `P-${i}`, nombre: `Producto ${i}`, precio: 1000 + i }),
    );
    await seed({ productos });
    await page.goto("/ventas/nueva");
    for (let i = 0; i < 12; i++) {
      await page.locator(`[data-producto="p${i}"]`).click();
    }
    const pageScroll = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    expect(pageScroll).toBeLessThanOrEqual(0);
    const lineas = page.getByRole("list", { name: "Productos del ticket" });
    expect(await lineas.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
    await expect(ticket(page).getByRole("button", { name: /^Registrar venta/ })).toBeInViewport();
  });

  test("leaving with products asks first; registering does not", async ({ page, seed }) => {
    await seed({ productos: catalogoIva() });
    await page.goto("/ventas/nueva");
    await page.locator('[data-producto="p1"]').click();
    await page.getByRole("navigation", { name: "Módulos" }).getByRole("link", { name: "Clientes" }).click();
    const dialog = page.getByRole("dialog", { name: "¿Descartar el ticket?" });
    await expect(dialog).toContainText("1 producto");
    await dialog.getByRole("button", { name: "Seguir vendiendo" }).click();
    await expect(page).toHaveURL(/\/ventas\/nueva$/);
    await expect(page.locator("#venta-cantidad-p1")).toBeVisible();

    await ticket(page).getByRole("button", { name: /^Registrar venta/ }).click();
    await expect(page).toHaveURL(/\/ventas$/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});

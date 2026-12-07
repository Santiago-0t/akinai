import { choose, expect, producto, proveedor, test } from "./fixtures.ts";

test.describe("Compras", () => {
  test.beforeEach(async ({ seed }) => {
    await seed({
      productos: [producto({ id: "p1", stock: 10, costo: 1000 }), producto({ id: "p2", codigo: "BOR-01", nombre: "Borrador", stock: 0 })],
      proveedores: [proveedor()],
    });
  });

  test("registers a purchase: stock goes up and the cost is a weighted average", async ({ page, stored }) => {
    await page.goto("/compras");
    await page.getByRole("link", { name: "Registrar la primera compra" }).click();
    await page.locator('[data-producto="p1"]').click();
    await expect(page.locator("#compra-costo-p1")).toHaveValue("1.000");
    await page.locator("#compra-cantidad-p1").fill("10");
    await page.locator("#compra-costo-p1").fill("1400");
    await page.locator('[data-producto="p2"]').click();
    await page.locator("#compra-cantidad-p2").fill("5");
    await page.locator("#compra-costo-p2").fill("600");

    const submit = page.getByRole("form", { name: "Compra" }).getByRole("button", { name: /^Registrar compra/ });
    await expect(submit).toHaveText("Registrar compra · $ 17.000");
    await submit.click();
    await expect(page.locator("#compra-proveedor-error")).toHaveText("Elija el proveedor.");
    await choose(page, "compra-proveedor", "s1");
    await page.locator("#compra-factura").fill("fe-12#");
    await expect(page.locator("#compra-factura")).toHaveValue("FE-12");
    await submit.click();

    await expect(page).toHaveURL(/\/compras$/);
    await expect(page.getByRole("status")).toHaveText("Se registró la compra #1 por $ 17.000.");
    const productos = await stored<{ id: string; stock: number; costo: number }>("productos");
    expect(productos.map((p) => [p.id, p.stock, p.costo])).toEqual([["p1", 20, 1200], ["p2", 5, 600]]);
  });

  test("cancelling restores stock and the previous cost", async ({ page, stored }) => {
    await page.goto("/compras/nueva");
    await page.locator('[data-producto="p1"]').click();
    await page.locator("#compra-cantidad-p1").fill("10");
    await page.locator("#compra-costo-p1").fill("1400");
    await choose(page, "compra-proveedor", "s1");
    await page.getByRole("form", { name: "Compra" }).getByRole("button", { name: /^Registrar compra/ }).click();
    await expect(page).toHaveURL(/\/compras$/);

    await page.getByRole("button", { name: "Ver la compra #1" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Anular compra" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Sí, anular" }).click();
    await expect(page.getByRole("status")).toHaveText(/^Se anuló la compra #1/);
    const [p1] = await stored<{ stock: number; costo: number }>("productos");
    expect([p1.stock, p1.costo]).toEqual([10, 1000]);
  });

  test("suppliers: create, reject a duplicate document, search", async ({ page }) => {
    await page.goto("/compras?vista=proveedores");
    await page.getByRole("button", { name: "Nuevo proveedor" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.locator("#proveedor-nombre").fill("Distribuidora Andina");
    await dialog.locator("#proveedor-numeroDocumento").fill("900555123-4");
    await dialog.getByRole("button", { name: "Registrar proveedor" }).click();
    await expect(dialog.locator("#proveedor-numeroDocumento-error")).toHaveText("Ya existe un proveedor con este documento.");
    await dialog.locator("#proveedor-numeroDocumento").fill("800111222-3");
    await dialog.locator("#proveedor-contacto").fill("Pedro Ruiz");
    await dialog.getByRole("button", { name: "Registrar proveedor" }).click();
    await expect(page.getByRole("status")).toHaveText("Se registró a Distribuidora Andina.");
    await page.locator("#proveedores-search").fill("pedro");
    await expect(page.locator("main tbody tr")).toHaveCount(1);
  });
});

import { catalogoIva, cliente, expect, test } from "./fixtures.ts";

test.describe("Ventas: historial, comprobante y anulación", () => {
  test.beforeEach(async ({ page, seed }) => {
    await seed({ productos: catalogoIva(), clientes: [cliente()] });
    // Register one sale through the UI, so the history holds a real one.
    await page.goto("/ventas/nueva");
    await page.locator('[data-producto="p1"]').click();
    await page.locator("#venta-cantidad-p1").fill("2");
    await page.getByRole("form", { name: "Ticket de venta" }).getByRole("button", { name: /^Registrar venta/ }).click();
    await expect(page).toHaveURL(/\/ventas$/);
  });

  test("lists the sale and searches by number", async ({ page }) => {
    await expect(page.locator("main tbody tr")).toHaveCount(1);
    await expect(page.locator("main tbody tr").first()).toContainText("#1");
    await page.locator("#ventas-search").fill("#2");
    await expect(page.getByText("Ninguna venta coincide con «#2».")).toBeVisible();
  });

  test("prints the receipt with the IVA breakdown", async ({ page }) => {
    await page.evaluate(() => {
      (window as unknown as { __prints: number }).__prints = 0;
      window.print = () => {
        (window as unknown as { __prints: number }).__prints++;
      };
    });
    await page.getByRole("button", { name: "Ver la venta #1" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Imprimir comprobante" }).click();
    expect(await page.evaluate(() => (window as unknown as { __prints: number }).__prints)).toBe(1);
    const recibo = page.locator(".print-root");
    await expect(recibo).toContainText("000001");
    await expect(recibo).toContainText("Discriminación del IVA incluido");
    await expect(recibo).toContainText("no es una factura electrónica");
    await page.emulateMedia({ media: "print" });
    await expect(recibo).toBeVisible();
    await expect(page.locator("#root")).toBeHidden();
  });

  test("cancelling returns the stock and keeps the sale in the history", async ({ page, stored }) => {
    await page.getByRole("button", { name: "Ver la venta #1" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Anular venta" }).click();
    await dialog.getByRole("button", { name: "Sí, anular" }).click();
    await expect(page.getByRole("status")).toHaveText("Se anuló la venta #1; sus productos volvieron al stock.");
    await expect(dialog).toContainText("Anulada el");
    const [p1] = await stored<{ stock: number }>("productos");
    expect(p1.stock).toBe(40);
  });
});

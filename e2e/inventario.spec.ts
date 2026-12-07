import { expect, test } from "./fixtures.ts";

test("a product's stock changes only through recorded movements", async ({ page, stored }) => {
  await page.goto("/productos");
  await page.getByRole("button", { name: "Nuevo producto" }).click();
  const form = page.getByRole("dialog");
  await form.locator("#producto-codigo").fill("cua-a5");
  await form.locator("#producto-nombre").fill("Cuaderno A5");
  await form.locator("#producto-precio").fill("11900");
  await form.locator("#producto-stock").fill("10");
  await form.locator("#producto-stockMinimo").fill("3");
  await form.getByRole("button", { name: "Registrar producto" }).click();
  await expect(page.getByRole("status")).toHaveText("Se registró Cuaderno A5.");

  await page.getByRole("button", { name: "Inventario de Cuaderno A5" }).click();
  const panel = page.getByRole("dialog", { name: "Inventario · Cuaderno A5" });
  const historial = panel.locator("section tbody tr");
  await expect(historial).toHaveCount(1);
  await expect(historial.first()).toContainText("Stock inicial");

  await panel.locator("#inventario-entrada-cantidad").fill("12");
  await panel.locator("#inventario-motivo").fill("Compra a Papelería Central");
  await panel.getByRole("button", { name: "Registrar entrada", exact: true }).last().click();
  await expect(panel.getByRole("status")).toHaveText("Se registró la entrada de 12 und.");

  await panel.getByRole("button", { name: "Ajustar stock", exact: true }).first().click();
  await expect(panel.locator("#inventario-ajuste-cantidad")).toHaveValue("22");
  await panel.locator("#inventario-ajuste-cantidad").fill("2");
  await panel.locator("#inventario-motivo").fill("Conteo");
  await panel.getByRole("button", { name: "Ajustar stock", exact: true }).last().click();
  await expect(panel.getByRole("status")).toHaveText("Stock ajustado de 22 a 2 und.");
  await expect(panel).toContainText("Stock bajo (mínimo 3)");
  await expect(historial.first()).toContainText("Ajuste · Conteo");

  await panel.getByRole("button", { name: "Cerrar" }).click();
  await page.getByRole("button", { name: "Editar Cuaderno A5" }).click();
  await expect(page.locator("#producto-stock")).toHaveJSProperty("readOnly", true);
  const [producto] = await stored<{ stock: number }>("productos");
  expect(producto.stock).toBe(2);
});

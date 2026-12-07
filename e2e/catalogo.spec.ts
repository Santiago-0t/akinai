import { expect, test } from "./fixtures.ts";

test("clients: fields accept only their characters; duplicates are rejected", async ({ page }) => {
  await page.goto("/clientes");
  await page.getByRole("button", { name: "Registrar cliente" }).click();
  const form = page.getByRole("dialog");
  await form.locator("#cliente-nombre").pressSequentially("Pérez & Cía. S.A.S.*");
  await expect(form.locator("#cliente-nombre")).toHaveValue("Pérez & Cía. S.A.S.");
  await form.locator("#cliente-numeroDocumento").pressSequentially("10a2b3");
  await expect(form.locator("#cliente-numeroDocumento")).toHaveValue("1023");
  await form.getByRole("button", { name: "Registrar cliente" }).click();
  await expect(page.getByRole("status")).toHaveText("Se registró a Pérez & Cía. S.A.S.");

  await page.getByRole("button", { name: "Nuevo cliente" }).click();
  await form.locator("#cliente-nombre").fill("Otro");
  await form.locator("#cliente-numeroDocumento").fill("1023");
  await form.getByRole("button", { name: "Registrar cliente" }).click();
  await expect(form.locator("#cliente-numeroDocumento-error")).toHaveText("Ya existe un cliente con este documento.");
});

test("products: price as pesos, IVA rate, low-stock filter and delete", async ({ page }) => {
  await page.goto("/productos");
  await page.getByRole("button", { name: "Registrar producto" }).click();
  const form = page.getByRole("dialog");
  await form.locator("#producto-codigo").fill("bor-01");
  await form.locator("#producto-nombre").fill("Borrador");
  await form.locator("#producto-precio").pressSequentially("1500");
  await expect(form.locator("#producto-precio")).toHaveValue("1.500");
  const tarifa = form.locator("#producto-tarifaIva");
  await tarifa.click();
  await page.locator(`[id="${await tarifa.getAttribute("aria-controls")}"] [data-value="0"]`).click();
  await form.locator("#producto-stock").fill("2");
  await form.locator("#producto-stockMinimo").fill("5");
  await form.getByRole("button", { name: "Registrar producto" }).click();

  const fila = page.locator("main tbody tr").filter({ hasText: "Borrador" });
  await expect(fila).toContainText("BOR-01");
  await expect(fila).toContainText("Exento de IVA");
  await expect(fila).toContainText("Stock bajo");
  await page.getByLabel("Solo stock bajo").check();
  await expect(page.locator("main tbody tr")).toHaveCount(1);

  await page.getByRole("button", { name: "Eliminar Borrador" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Eliminar" }).click();
  await expect(page.getByRole("status")).toHaveText("Se eliminó Borrador.");
});

import { expect, test } from "./fixtures.ts";

const linea = (o: Record<string, unknown> = {}) => ({
  productoId: "p1", codigo: "CUA-A5", nombre: "Cuaderno A5", unidad: "und", precioUnitario: 11900, cantidad: 1,
  descuento: 0, descuentoValor: 0, tarifaIva: 19, costoUnitario: 8000, subtotal: 11900, ...o,
});
const venta = (o: Record<string, unknown>) => ({
  clienteId: null, clienteNombre: "Consumidor final", lineas: [linea()], subtotal: 11900, descuentoTotal: 0,
  impuestos: [{ tarifa: 19, base: 10000, iva: 1900 }], total: 11900, notas: "", estado: "registrada", anuladaEn: null, ...o,
});

test("shows today's sales, profit, IVA and purchases", async ({ page, seed }) => {
  const ahora = new Date().toISOString();
  await seed({
    ventas: [
      venta({ id: "v1", numero: 1, fecha: ahora }),
      venta({
        id: "v2", numero: 2, fecha: ahora, clienteId: "c1", clienteNombre: "Ferretería El Roble",
        lineas: [linea({ cantidad: 2, subtotal: 21420, descuento: 10, descuentoValor: 2380 }), linea({ productoId: "p2", codigo: "ARR-01", nombre: "Arroz 1 kg", precioUnitario: 10500, tarifaIva: 5, costoUnitario: null, subtotal: 10500 })],
        subtotal: 34300, descuentoTotal: 2380, impuestos: [{ tarifa: 19, base: 18000, iva: 3420 }, { tarifa: 5, base: 10000, iva: 500 }], total: 31920,
      }),
      venta({ id: "v3", numero: 3, fecha: ahora, estado: "anulada", anuladaEn: ahora }),
    ],
    compras: [{ id: "k1", numero: 1, fecha: ahora, proveedorId: "s1", proveedorNombre: "Central", facturaProveedor: "", lineas: [], total: 50000, notas: "", estado: "registrada", anuladaEn: null }],
  });
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Hoy" }).click();
  const kpis = page.getByRole("region", { name: "Resumen del periodo" }).locator("article");
  await expect(kpis.nth(0).locator("p[aria-label]")).toHaveAttribute("aria-label", "$ 43.820");
  await expect(kpis.nth(0)).toContainText("2 ventas");
  await expect(kpis.nth(1).locator("p[aria-label]")).toHaveAttribute("aria-label", "$ 9.320");
  await expect(kpis.nth(1)).toContainText("Margen 28");
  await expect(kpis.nth(2).locator("p[aria-label]")).toHaveAttribute("aria-label", "$ 5.820");
  await expect(kpis.nth(3).locator("p[aria-label]")).toHaveAttribute("aria-label", "$ 50.000");
  const iva = page.locator("section[aria-labelledby='informe-iva'] tfoot");
  await expect(iva).toContainText("Total$ 38.000$ 5.820$ 43.820");
  await page.getByRole("button", { name: "Mes anterior" }).click();
  await expect(page.getByText("No hay ventas registradas en este periodo.")).toBeVisible();
});

test("the old /informes address redirects to the dashboard", async ({ page }) => {
  await page.goto("/informes");
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Dashboard");
});

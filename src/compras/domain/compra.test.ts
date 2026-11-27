import { describe, expect, it } from "vitest";
import type { Producto } from "../../productos/domain/producto.ts";
import { costoPromedio, crearLineaCompra, revertirCosto, validateCosto, validateCantidadCompra } from "./compra.ts";

const cuaderno: Producto = {
  id: "p1",
  creadoEn: "2026-11-01T00:00:00.000Z",
  codigo: "CUA-A5",
  nombre: "Cuaderno A5",
  categoria: "",
  unidad: "und",
  precio: 11900,
  stock: 10,
  stockMinimo: 5,
  descripcion: "",
  tarifaIva: 19,
  costo: 1000,
};

describe("costoPromedio (weighted average)", () => {
  it("mixes the stock on hand with what comes in", () => {
    // The example the user approved: 10 und a $1.000 + 10 und a $1.400 → $1.200.
    expect(costoPromedio({ stock: 10, costo: 1000 }, 10, 1400)).toBe(1200);
  });

  it("rounds to whole pesos", () => {
    expect(costoPromedio({ stock: 2, costo: 1000 }, 1, 1001)).toBe(1000);
    expect(costoPromedio({ stock: 1, costo: 1000 }, 2, 1001)).toBe(1001);
  });

  it("takes the purchase cost when there was no stock", () => {
    expect(costoPromedio({ stock: 0, costo: 900 }, 5, 1300)).toBe(1300);
  });

  it("takes the purchase cost when the current cost is unknown (0)", () => {
    expect(costoPromedio({ stock: 40, costo: 0 }, 10, 1300)).toBe(1300);
  });
});

describe("revertirCosto (cancelling a purchase)", () => {
  it("takes the cancelled units out of the average", () => {
    expect(revertirCosto({ stock: 20, costo: 1200 }, 10, 1400)).toBe(1000);
  });

  it("keeps the cost when no stock would remain", () => {
    expect(revertirCosto({ stock: 10, costo: 1200 }, 10, 1400)).toBe(1200);
  });

  it("never goes below zero", () => {
    expect(revertirCosto({ stock: 11, costo: 100 }, 10, 5000)).toBe(0);
  });
});

describe("crearLineaCompra", () => {
  it("copies the product and computes the subtotal", () => {
    expect(crearLineaCompra(cuaderno, 12, 1250)).toEqual({
      productoId: "p1",
      codigo: "CUA-A5",
      nombre: "Cuaderno A5",
      unidad: "und",
      cantidad: 12,
      costoUnitario: 1250,
      subtotal: 15000,
    });
  });
});

describe("validation", () => {
  it.each([0, -1, 1.5, Number.NaN])("rejects the quantity %s", (cantidad) => {
    expect(validateCantidadCompra(cantidad)).toBe("La cantidad debe ser un número entero mayor que 0.");
  });

  it.each([0, -5, 12.5, Number.NaN])("rejects the cost %s", (costo) => {
    expect(validateCosto(costo)).toBe("El costo debe ser un valor en pesos mayor que 0, sin decimales.");
  });

  it("accepts whole quantities and costs", () => {
    expect(validateCantidadCompra(3)).toBeUndefined();
    expect(validateCosto(1250)).toBeUndefined();
  });
});

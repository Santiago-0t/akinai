import { describe, expect, it } from "vitest";
import type { Producto } from "../../productos/domain/producto.ts";
import { calcularTotal, crearLinea, validateCantidad } from "./venta.ts";

const cuaderno: Producto = {
  id: "p1",
  creadoEn: "2026-11-26T00:00:00.000Z",
  codigo: "CUA-A5",
  nombre: "Cuaderno A5",
  categoria: "Papelería",
  unidad: "und",
  precio: 12500,
  stock: 40,
  stockMinimo: 10,
  descripcion: "",
  tarifaIva: 19,
};

describe("crearLinea", () => {
  it("copies the product's code, name, unit and price, and computes the subtotal", () => {
    expect(crearLinea(cuaderno, 3)).toEqual({
      productoId: "p1",
      codigo: "CUA-A5",
      nombre: "Cuaderno A5",
      unidad: "und",
      precioUnitario: 12500,
      cantidad: 3,
      subtotal: 37500,
    });
  });
});

describe("calcularTotal", () => {
  it("adds the line subtotals", () => {
    expect(calcularTotal([crearLinea(cuaderno, 3), crearLinea({ ...cuaderno, id: "p2", precio: 1500 }, 2)])).toBe(
      40500,
    );
  });

  it("is zero without lines", () => {
    expect(calcularTotal([])).toBe(0);
  });
});

describe("validateCantidad", () => {
  it("accepts a quantity within stock", () => {
    expect(validateCantidad(5, 40)).toBeUndefined();
    expect(validateCantidad(40, 40)).toBeUndefined();
  });

  it.each([0, -1, 1.5, Number.NaN])("rejects the quantity %s", (cantidad) => {
    expect(validateCantidad(cantidad, 40)).toBe("La cantidad debe ser un número entero mayor que 0.");
  });

  it("rejects more than the available stock", () => {
    expect(validateCantidad(41, 40)).toBe("Solo hay 40 disponibles.");
  });

  it("explains when the product is out of stock", () => {
    expect(validateCantidad(1, 0)).toBe("El producto está agotado.");
  });
});

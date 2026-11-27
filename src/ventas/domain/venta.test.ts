import { describe, expect, it } from "vitest";
import type { Producto } from "../../productos/domain/producto.ts";
import {
  calcularTotal,
  calcularTotales,
  crearLinea,
  numeroComprobante,
  validateCantidad,
  validateDescuento,
} from "./venta.ts";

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
  costo: 0,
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
      descuento: 0,
      descuentoValor: 0,
      tarifaIva: 19,
      costoUnitario: null,
      subtotal: 37500,
    });
  });

  it("keeps the product's cost at sale time, for margins", () => {
    expect(crearLinea({ ...cuaderno, costo: 8000 }, 2).costoUnitario).toBe(8000);
  });

  it("applies a percentage discount, rounded to whole pesos", () => {
    expect(crearLinea({ ...cuaderno, precio: 11900 }, 2, 10)).toMatchObject({
      descuento: 10,
      descuentoValor: 2380,
      subtotal: 21420,
    });
    expect(crearLinea({ ...cuaderno, precio: 999 }, 1, 15).descuentoValor).toBe(150);
  });
});

describe("calcularTotales", () => {
  // Prices include IVA: each rate's total splits into base + IVA.
  it("adds gross amounts and discounts and splits the IVA included per rate", () => {
    const lineas = [
      crearLinea({ ...cuaderno, precio: 11900, tarifaIva: 19 }, 2, 10),
      crearLinea({ ...cuaderno, id: "p2", precio: 10500, tarifaIva: 5 }, 1),
      crearLinea({ ...cuaderno, id: "p3", precio: 5000, tarifaIva: 0 }, 1),
    ];

    expect(calcularTotales(lineas)).toEqual({
      subtotal: 39300,
      descuentoTotal: 2380,
      total: 36920,
      impuestos: [
        { tarifa: 19, base: 18000, iva: 3420 },
        { tarifa: 5, base: 10000, iva: 500 },
        { tarifa: 0, base: 5000, iva: 0 },
      ],
    });
  });

  it("groups lines with the same rate before rounding", () => {
    const lineas = [crearLinea(cuaderno, 1), crearLinea({ ...cuaderno, id: "p2", precio: 1500 }, 1)];

    expect(calcularTotales(lineas).impuestos).toEqual([{ tarifa: 19, base: 11765, iva: 2235 }]);
  });

  it("is zero without lines", () => {
    expect(calcularTotales([])).toEqual({ subtotal: 0, descuentoTotal: 0, total: 0, impuestos: [] });
  });
});

describe("validateDescuento", () => {
  it.each([0, 15, 100])("accepts %i %%", (descuento) => {
    expect(validateDescuento(descuento)).toBeUndefined();
  });

  it.each([-1, 101, 2.5, Number.NaN])("rejects %s", (descuento) => {
    expect(validateDescuento(descuento)).toBe("El descuento debe ser un número entero entre 0 y 100.");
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

describe("numeroComprobante", () => {
  it("pads the sale number to six digits", () => {
    expect(numeroComprobante(2)).toBe("000002");
    expect(numeroComprobante(1234567)).toBe("1234567");
  });
});

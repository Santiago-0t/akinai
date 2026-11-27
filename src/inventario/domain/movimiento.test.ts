import { describe, expect, it } from "vitest";
import type { Producto } from "../../productos/domain/producto.ts";
import { aplicarMovimiento, describirMovimiento, validateAjuste, validateEntrada } from "./movimiento.ts";

const cuaderno: Producto = {
  id: "p1",
  creadoEn: "2026-11-01T00:00:00.000Z",
  codigo: "CUA-A5",
  nombre: "Cuaderno A5",
  categoria: "",
  unidad: "und",
  precio: 12500,
  stock: 40,
  stockMinimo: 10,
  descripcion: "",
  tarifaIva: 19,
  costo: 0,
};

describe("aplicarMovimiento", () => {
  it("returns the product with its new stock and the movement that explains it", () => {
    const { producto, movimiento } = aplicarMovimiento(
      cuaderno,
      { tipo: "venta", stockNuevo: 37, ventaNumero: 4 },
      "m1",
      "2026-11-27T10:00:00.000Z",
    );

    expect(producto).toEqual({ ...cuaderno, stock: 37 });
    expect(movimiento).toEqual({
      id: "m1",
      productoId: "p1",
      codigo: "CUA-A5",
      nombre: "Cuaderno A5",
      unidad: "und",
      fecha: "2026-11-27T10:00:00.000Z",
      tipo: "venta",
      cantidad: -3,
      stockAnterior: 40,
      stockNuevo: 37,
      motivo: "",
      ventaNumero: 4,
      compraNumero: null,
    });
  });
});

describe("validateEntrada", () => {
  it("accepts a whole quantity above 0 with a reason", () => {
    expect(validateEntrada({ cantidad: "12", motivo: "Compra a Papelería Central" })).toEqual({});
  });

  it("requires the quantity and the reason", () => {
    expect(validateEntrada({ cantidad: "", motivo: "  " })).toEqual({
      cantidad: "La cantidad debe ser un número entero mayor que 0.",
      motivo: "Indique el motivo del movimiento.",
    });
  });

  it.each(["0", "-2", "1.5", "doce"])("rejects the quantity %s", (cantidad) => {
    expect(validateEntrada({ cantidad, motivo: "Compra" }).cantidad).toBe(
      "La cantidad debe ser un número entero mayor que 0.",
    );
  });

  it("limits the reason to 200 characters", () => {
    expect(validateEntrada({ cantidad: "1", motivo: "a".repeat(201) })).toEqual({
      motivo: "El motivo admite como máximo 200 caracteres.",
    });
  });
});

describe("validateAjuste", () => {
  it("accepts a new whole stock, 0 included, different from the current one", () => {
    expect(validateAjuste({ stock: "38", motivo: "Conteo físico" }, 40)).toEqual({});
    expect(validateAjuste({ stock: "0", motivo: "Mercancía dañada" }, 40)).toEqual({});
  });

  it("rejects an empty or invalid stock", () => {
    expect(validateAjuste({ stock: "", motivo: "Conteo" }, 40)).toEqual({
      stock: "El stock debe ser un número entero, 0 o mayor.",
    });
    expect(validateAjuste({ stock: "-1", motivo: "Conteo" }, 40).stock).toBe(
      "El stock debe ser un número entero, 0 o mayor.",
    );
  });

  it("rejects a stock equal to the current one", () => {
    expect(validateAjuste({ stock: "40", motivo: "Conteo" }, 40)).toEqual({
      stock: "El stock nuevo es igual al actual.",
    });
  });

  it("requires the reason", () => {
    expect(validateAjuste({ stock: "30", motivo: "" }, 40)).toEqual({
      motivo: "Indique el motivo del movimiento.",
    });
  });
});

describe("describirMovimiento", () => {
  it("names each kind of movement", () => {
    const base = { motivo: "", ventaNumero: null, compraNumero: null };
    expect(describirMovimiento({ ...base, tipo: "inicial" })).toBe("Stock inicial");
    expect(describirMovimiento({ ...base, tipo: "entrada", motivo: "Compra" })).toBe("Entrada · Compra");
    expect(describirMovimiento({ ...base, tipo: "ajuste", motivo: "Conteo" })).toBe("Ajuste · Conteo");
    expect(describirMovimiento({ ...base, tipo: "venta", ventaNumero: 4 })).toBe("Venta #4");
    expect(describirMovimiento({ ...base, tipo: "anulacion", ventaNumero: 4 })).toBe("Anulación de la venta #4");
    expect(describirMovimiento({ ...base, tipo: "compra", compraNumero: 3, motivo: "Papelería Central" })).toBe(
      "Compra #3 · Papelería Central",
    );
    expect(describirMovimiento({ ...base, tipo: "anulacion-compra", compraNumero: 3, motivo: "Papelería Central" })).toBe(
      "Anulación de la compra #3",
    );
  });
});

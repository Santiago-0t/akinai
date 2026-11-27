import { describe, expect, it } from "vitest";
import {
  emptyProductoInput,
  estadoStock,
  margen,
  toProductoInput,
  normalizeProductoInput,
  validateProducto,
  type ProductoInput,
} from "./producto.ts";

const valid: ProductoInput = {
  codigo: "CUA-A5",
  nombre: "Cuaderno A5",
  categoria: "Papelería",
  unidad: "und",
  precio: "12.500",
  stock: "40",
  stockMinimo: "10",
  descripcion: "",
  tarifaIva: 19,
};

describe("validateProducto", () => {
  it("accepts a complete product", () => {
    expect(validateProducto(valid)).toEqual({});
  });

  it("accepts a product with only the required fields", () => {
    expect(
      validateProducto({ ...valid, categoria: "", stockMinimo: "", descripcion: "" }),
    ).toEqual({});
  });

  it("requires the code", () => {
    expect(validateProducto({ ...valid, codigo: " " })).toEqual({
      codigo: "El código es obligatorio.",
    });
  });

  it("rejects codes with symbols other than hyphens", () => {
    expect(validateProducto({ ...valid, codigo: "CUA/A5" })).toEqual({
      codigo: "Use solo letras, números y guiones.",
    });
  });

  it("limits the code to 30 characters", () => {
    expect(validateProducto({ ...valid, codigo: "A".repeat(31) })).toEqual({
      codigo: "El código admite como máximo 30 caracteres.",
    });
  });

  it("rejects names and categories with symbols", () => {
    expect(validateProducto({ ...valid, nombre: "Cuaderno A5 (rayado), 100 h." })).toEqual({});
    expect(validateProducto({ ...valid, nombre: "Cuaderno */5", categoria: "Útiles!" })).toEqual({
      nombre: "Use solo letras, números, espacios y . , - & ' ( )",
      categoria: "Use solo letras, números, espacios y guiones.",
    });
  });

  it("requires the name", () => {
    expect(validateProducto({ ...valid, nombre: "" })).toEqual({
      nombre: "El nombre es obligatorio.",
    });
  });

  it("requires the price", () => {
    expect(validateProducto({ ...valid, precio: "" })).toEqual({
      precio: "El precio es obligatorio.",
    });
  });

  it.each(["12,5", "12.50", "-100", "abc", "1.2.3"])("rejects the price %s", (precio) => {
    expect(validateProducto({ ...valid, precio })).toEqual({
      precio: "Escriba el precio en pesos, sin decimales; por ejemplo 12500 o 12.500.",
    });
  });

  it("treats an empty stock as 0, since 0 is only the placeholder", () => {
    expect(validateProducto({ ...valid, stock: "" })).toEqual({});
    expect(normalizeProductoInput({ ...valid, stock: "", stockMinimo: "" })).toMatchObject({
      stock: 0,
      stockMinimo: 0,
    });
  });

  it.each(["-1", "2.5", "diez"])("rejects the stock %s", (stock) => {
    expect(validateProducto({ ...valid, stock })).toEqual({
      stock: "El stock debe ser un número entero, 0 o mayor.",
    });
  });

  it("rejects a negative minimum stock", () => {
    expect(validateProducto({ ...valid, stockMinimo: "-3" })).toEqual({
      stockMinimo: "El stock mínimo debe ser un número entero, 0 o mayor.",
    });
  });

  it("limits the description to 500 characters", () => {
    expect(validateProducto({ ...valid, descripcion: "a".repeat(501) })).toEqual({
      descripcion: "La descripción admite como máximo 500 caracteres.",
    });
  });
});

describe("normalizeProductoInput", () => {
  it("parses numbers, uppercases the code and trims text", () => {
    expect(
      normalizeProductoInput({
        ...valid,
        codigo: " cua-a5 ",
        nombre: " Cuaderno A5 ",
        precio: "1.250.000",
        stockMinimo: "",
      }),
    ).toEqual({
      codigo: "CUA-A5",
      nombre: "Cuaderno A5",
      categoria: "Papelería",
      unidad: "und",
      precio: 1250000,
      stock: 40,
      stockMinimo: 0,
      descripcion: "",
      tarifaIva: 19,
    });
  });
});

describe("tarifa de IVA", () => {
  it("defaults new products to 19 %", () => {
    expect(emptyProductoInput().tarifaIva).toBe(19);
  });

  it.each([19, 5, 0] as const)("accepts and keeps the %i rate", (tarifaIva) => {
    expect(validateProducto({ ...valid, tarifaIva })).toEqual({});
    expect(normalizeProductoInput({ ...valid, tarifaIva }).tarifaIva).toBe(tarifaIva);
  });

  it("rejects a rate outside the list", () => {
    expect(validateProducto({ ...valid, tarifaIva: 16 as never })).toEqual({
      tarifaIva: "Elija una tarifa de IVA válida.",
    });
  });
});

describe("estadoStock", () => {
  it("is agotado when there is no stock", () => {
    expect(estadoStock({ stock: 0, stockMinimo: 0 })).toBe("agotado");
  });

  it("is bajo when the stock is at or below the minimum", () => {
    expect(estadoStock({ stock: 10, stockMinimo: 10 })).toBe("bajo");
    expect(estadoStock({ stock: 3, stockMinimo: 10 })).toBe("bajo");
  });

  it("is ok above the minimum", () => {
    expect(estadoStock({ stock: 11, stockMinimo: 10 })).toBe("ok");
    expect(estadoStock({ stock: 5, stockMinimo: 0 })).toBe("ok");
  });
});

describe("toProductoInput", () => {
  it("leaves zero stock empty so the field shows its 0 placeholder", () => {
    expect(
      toProductoInput({ id: "1", creadoEn: "2026-11-26T00:00:00.000Z", costo: 0, ...normalizeProductoInput(valid), stock: 0, stockMinimo: 0 }),
    ).toMatchObject({ stock: "", stockMinimo: "" });
  });

  it("formats stored numbers back into form text, grouping the price", () => {
    expect(
      toProductoInput({
        id: "1",
        creadoEn: "2026-11-26T00:00:00.000Z",
        codigo: "CUA-A5",
        nombre: "Cuaderno A5",
        categoria: "",
        unidad: "caja",
        precio: 1250000,
        stock: 0,
        stockMinimo: 5,
        descripcion: "",
        tarifaIva: 5,
        costo: 0,
      }),
    ).toEqual({
      codigo: "CUA-A5",
      nombre: "Cuaderno A5",
      categoria: "",
      unidad: "caja",
      precio: "1.250.000",
      stock: "",
      stockMinimo: "5",
      descripcion: "",
      tarifaIva: 5,
    });
  });

  it("round-trips through validation and normalisation", () => {
    const text = toProductoInput({
      id: "1",
      creadoEn: "2026-11-26T00:00:00.000Z",
      costo: 0,
      ...normalizeProductoInput(valid),
    });
    expect(validateProducto(text)).toEqual({});
    expect(normalizeProductoInput(text)).toEqual(normalizeProductoInput(valid));
  });
});

describe("margen", () => {
  it("is the share of the price left after the cost", () => {
    expect(margen({ precio: 11900, costo: 8925 })).toBe(25);
  });

  it("is null while the cost is unknown", () => {
    expect(margen({ precio: 11900, costo: 0 })).toBeNull();
  });

  it("can be negative when selling below cost", () => {
    expect(margen({ precio: 1000, costo: 1200 })).toBe(-20);
  });
});

import { formatNumber } from "../../shared/format.ts";

export const UNIDADES = [
  { id: "und", label: "Unidad" },
  { id: "caja", label: "Caja" },
  { id: "paquete", label: "Paquete" },
  { id: "kg", label: "Kilogramo" },
  { id: "l", label: "Litro" },
  { id: "m", label: "Metro" },
] as const;

export type Unidad = (typeof UNIDADES)[number]["id"];

/** Editable fields as typed in the form; numbers arrive as text. */
export type ProductoInput = {
  codigo: string;
  nombre: string;
  categoria: string;
  unidad: Unidad;
  precio: string;
  stock: string;
  stockMinimo: string;
  descripcion: string;
};

/** Validated, normalised fields. Prices are whole pesos. */
export type ProductoData = {
  codigo: string;
  nombre: string;
  categoria: string;
  unidad: Unidad;
  precio: number;
  stock: number;
  stockMinimo: number;
  descripcion: string;
};

export type Producto = ProductoData & {
  id: string;
  /** ISO 8601 timestamp. */
  creadoEn: string;
};

export type ProductoField = keyof ProductoInput;

/** Field errors, plus `general` for problems not tied to one field. */
export type ProductoErrors = Partial<Record<ProductoField | "general", string>>;

export type EstadoStock = "ok" | "bajo" | "agotado";

export const CODIGO_MAX = 30;
export const NOMBRE_MAX = 120;
export const CATEGORIA_MAX = 60;
export const DESCRIPCION_MAX = 500;
const PRECIO_MAX = 1_000_000_000_000;

const CODIGO_PATTERN = /^[0-9A-Za-z-]+$/;
// Whole pesos, optionally grouped with dots: 12500 or 12.500 or 1.250.000.
const PRECIO_PATTERN = /^(\d+|\d{1,3}(\.\d{3})+)$/;
const ENTERO_PATTERN = /^\d+$/;

export function emptyProductoInput(): ProductoInput {
  return {
    codigo: "",
    nombre: "",
    categoria: "",
    unidad: "und",
    precio: "",
    stock: "0",
    stockMinimo: "0",
    descripcion: "",
  };
}

function parsePrecio(text: string): number {
  return Number(text.trim().replaceAll(".", ""));
}

function parseEntero(text: string): number {
  const trimmed = text.trim();
  return trimmed === "" ? 0 : Number(trimmed);
}

/** Assumes a valid input (see validateProducto). */
export function normalizeProductoInput(input: ProductoInput): ProductoData {
  return {
    codigo: input.codigo.trim().toUpperCase(),
    nombre: input.nombre.trim(),
    categoria: input.categoria.trim(),
    unidad: input.unidad,
    precio: parsePrecio(input.precio),
    stock: parseEntero(input.stock),
    stockMinimo: parseEntero(input.stockMinimo),
    descripcion: input.descripcion.trim(),
  };
}

/** Converts a stored product back into form text. */
export function toProductoInput(producto: Producto): ProductoInput {
  return {
    codigo: producto.codigo,
    nombre: producto.nombre,
    categoria: producto.categoria,
    unidad: producto.unidad,
    precio: formatNumber(producto.precio),
    stock: String(producto.stock),
    stockMinimo: String(producto.stockMinimo),
    descripcion: producto.descripcion,
  };
}

/** Returns one message per invalid field; an empty object means the product is valid. */
export function validateProducto(input: ProductoInput): ProductoErrors {
  const errors: ProductoErrors = {};
  const codigo = input.codigo.trim();
  const nombre = input.nombre.trim();
  const precio = input.precio.trim();
  const stock = input.stock.trim();
  const stockMinimo = input.stockMinimo.trim();

  if (!codigo) {
    errors.codigo = "El código es obligatorio.";
  } else if (!CODIGO_PATTERN.test(codigo)) {
    errors.codigo = "Use solo letras, números y guiones.";
  } else if (codigo.length > CODIGO_MAX) {
    errors.codigo = `El código admite como máximo ${CODIGO_MAX} caracteres.`;
  }

  if (!nombre) {
    errors.nombre = "El nombre es obligatorio.";
  } else if (nombre.length > NOMBRE_MAX) {
    errors.nombre = `El nombre admite como máximo ${NOMBRE_MAX} caracteres.`;
  }

  if (input.categoria.trim().length > CATEGORIA_MAX) {
    errors.categoria = `La categoría admite como máximo ${CATEGORIA_MAX} caracteres.`;
  }

  if (!precio) {
    errors.precio = "El precio es obligatorio.";
  } else if (!PRECIO_PATTERN.test(precio) || parsePrecio(precio) > PRECIO_MAX) {
    errors.precio = "Escriba el precio en pesos, sin decimales; por ejemplo 12500 o 12.500.";
  }

  if (!stock) {
    errors.stock = "El stock es obligatorio.";
  } else if (!ENTERO_PATTERN.test(stock)) {
    errors.stock = "El stock debe ser un número entero, 0 o mayor.";
  }

  if (stockMinimo && !ENTERO_PATTERN.test(stockMinimo)) {
    errors.stockMinimo = "El stock mínimo debe ser un número entero, 0 o mayor.";
  }

  if (input.descripcion.trim().length > DESCRIPCION_MAX) {
    errors.descripcion = `La descripción admite como máximo ${DESCRIPCION_MAX} caracteres.`;
  }

  return errors;
}

/** Agotado at zero; bajo at or below the minimum; ok otherwise. */
export function estadoStock({ stock, stockMinimo }: Pick<ProductoData, "stock" | "stockMinimo">): EstadoStock {
  if (stock === 0) {
    return "agotado";
  }
  return stock <= stockMinimo ? "bajo" : "ok";
}

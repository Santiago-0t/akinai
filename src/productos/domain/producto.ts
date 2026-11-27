import { CHARSETS, charsetMessage, isAllowed } from "../../shared/charset.ts";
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

/** Colombian IVA rates. Prices already include IVA; the rate only splits base and tax. */
export const TARIFAS_IVA = [
  { id: 19, label: "19 %" },
  { id: 5, label: "5 %" },
  { id: 0, label: "Exento" },
] as const;

export type TarifaIva = (typeof TARIFAS_IVA)[number]["id"];

export const TARIFA_IVA_DEFAULT: TarifaIva = 19;

export function isTarifaIva(value: unknown): value is TarifaIva {
  return TARIFAS_IVA.some((tarifa) => tarifa.id === value);
}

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
  tarifaIva: TarifaIva;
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
  tarifaIva: TarifaIva;
};

export type Producto = ProductoData & {
  id: string;
  /** ISO 8601 timestamp. */
  creadoEn: string;
  /**
   * Weighted-average unit cost in whole pesos, IVA included like the price. Set by
   * purchases only; 0 means unknown (no purchase recorded yet).
   */
  costo: number;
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
    stock: "",
    stockMinimo: "",
    descripcion: "",
    tarifaIva: TARIFA_IVA_DEFAULT,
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
    tarifaIva: input.tarifaIva,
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
    // Zero stays empty so the field shows its 0 placeholder instead of a 0 to delete.
    stock: producto.stock === 0 ? "" : String(producto.stock),
    stockMinimo: producto.stockMinimo === 0 ? "" : String(producto.stockMinimo),
    descripcion: producto.descripcion,
    tarifaIva: producto.tarifaIva,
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
  } else if (!isAllowed(CHARSETS.codigo, codigo)) {
    errors.codigo = charsetMessage(CHARSETS.codigo);
  } else if (codigo.length > CODIGO_MAX) {
    errors.codigo = `El código admite como máximo ${CODIGO_MAX} caracteres.`;
  }

  if (!nombre) {
    errors.nombre = "El nombre es obligatorio.";
  } else if (nombre.length > NOMBRE_MAX) {
    errors.nombre = `El nombre admite como máximo ${NOMBRE_MAX} caracteres.`;
  } else if (!isAllowed(CHARSETS.nombre, nombre)) {
    errors.nombre = charsetMessage(CHARSETS.nombre);
  }

  if (input.categoria.trim().length > CATEGORIA_MAX) {
    errors.categoria = `La categoría admite como máximo ${CATEGORIA_MAX} caracteres.`;
  } else if (!isAllowed(CHARSETS.categoria, input.categoria.trim())) {
    errors.categoria = charsetMessage(CHARSETS.categoria);
  }

  if (!precio) {
    errors.precio = "El precio es obligatorio.";
  } else if (!PRECIO_PATTERN.test(precio) || parsePrecio(precio) > PRECIO_MAX) {
    errors.precio = "Escriba el precio en pesos, sin decimales; por ejemplo 12500 o 12.500.";
  }

  // An empty stock means 0: the field shows 0 only as its placeholder.
  if (stock && !ENTERO_PATTERN.test(stock)) {
    errors.stock = "El stock debe ser un número entero, 0 o mayor.";
  }

  if (stockMinimo && !ENTERO_PATTERN.test(stockMinimo)) {
    errors.stockMinimo = "El stock mínimo debe ser un número entero, 0 o mayor.";
  }

  if (!isTarifaIva(input.tarifaIva)) {
    errors.tarifaIva = "Elija una tarifa de IVA válida.";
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

/**
 * Share of the price left after the cost, as a percentage with one decimal
 * (11.900 sold, 8.925 cost → 25). null while the cost is unknown.
 */
export function margen({ precio, costo }: Pick<Producto, "precio" | "costo">): number | null {
  if (costo <= 0 || precio <= 0) {
    return null;
  }
  return Math.round(((precio - costo) / precio) * 1000) / 10;
}

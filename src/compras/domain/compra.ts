import type { Producto, Unidad } from "../../productos/domain/producto.ts";
import { CHARSETS, charsetMessage, isAllowed } from "../../shared/charset.ts";

export type EstadoCompra = "registrada" | "anulada";

/** A purchased line. Code, name and unit are copied so the history survives catalog edits. */
export type LineaCompra = {
  productoId: string;
  codigo: string;
  nombre: string;
  unidad: Unidad;
  cantidad: number;
  /** Whole pesos per unit, IVA included like sale prices. */
  costoUnitario: number;
  subtotal: number;
  /** The product's average cost before this purchase (0 = unknown) and the one it left. */
  costoAnterior: number;
  costoResultante: number;
};

export type Compra = {
  id: string;
  /** Consecutive, starting at 1. */
  numero: number;
  /** ISO 8601 timestamp. */
  fecha: string;
  proveedorId: string;
  proveedorNombre: string;
  /** The supplier's own invoice number, if given. */
  facturaProveedor: string;
  lineas: LineaCompra[];
  total: number;
  notas: string;
  estado: EstadoCompra;
  anuladaEn: string | null;
};

export type LineaCompraInput = { productoId: string; cantidad: number; costoUnitario: number };

export type CompraInput = {
  proveedorId: string;
  facturaProveedor: string;
  lineas: LineaCompraInput[];
  notas: string;
};

export type CompraErrors = {
  general?: string;
  proveedor?: string;
  facturaProveedor?: string;
  notas?: string;
  /** Messages keyed by productoId. */
  cantidades?: Record<string, string>;
  costos?: Record<string, string>;
};

export const FACTURA_MAX = 40;
export const NOTAS_MAX = 500;

type Costeado = Pick<Producto, "stock" | "costo">;

/**
 * Weighted-average cost after a purchase: the stock on hand at its cost, mixed with
 * the units coming in at theirs (10 at $1.000 + 10 at $1.400 → $1.200). With no stock,
 * or no known cost yet (0), the purchase cost becomes the cost.
 */
export function costoPromedio({ stock, costo }: Costeado, cantidad: number, costoUnitario: number): number {
  if (stock <= 0 || costo <= 0) {
    return costoUnitario;
  }
  return Math.round((stock * costo + cantidad * costoUnitario) / (stock + cantidad));
}

/**
 * The cost a product gets back when a purchase is cancelled: the one it had before the
 * purchase, unless a later purchase already changed it (then the current one stays).
 * Undoing an average algebraically breaks once sales happened in between.
 */
export function costoTrasAnular(costoActual: number, linea: Pick<LineaCompra, "costoAnterior" | "costoResultante">): number {
  return costoActual === linea.costoResultante ? linea.costoAnterior : costoActual;
}

export function crearLineaCompra(producto: Producto, cantidad: number, costoUnitario: number): LineaCompra {
  return {
    productoId: producto.id,
    codigo: producto.codigo,
    nombre: producto.nombre,
    unidad: producto.unidad,
    cantidad,
    costoUnitario,
    subtotal: cantidad * costoUnitario,
    costoAnterior: producto.costo,
    costoResultante: costoPromedio(producto, cantidad, costoUnitario),
  };
}

export function validateCantidadCompra(cantidad: number): string | undefined {
  return Number.isInteger(cantidad) && cantidad >= 1
    ? undefined
    : "La cantidad debe ser un número entero mayor que 0.";
}

export function validateCosto(costo: number): string | undefined {
  return Number.isInteger(costo) && costo >= 1
    ? undefined
    : "El costo debe ser un valor en pesos mayor que 0, sin decimales.";
}

export function validateFactura(factura: string): string | undefined {
  if (factura.length > FACTURA_MAX) {
    return `El número de factura admite como máximo ${FACTURA_MAX} caracteres.`;
  }
  return isAllowed(CHARSETS.codigo, factura) ? undefined : charsetMessage(CHARSETS.codigo);
}

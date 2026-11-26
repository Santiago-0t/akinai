import type { Producto, Unidad } from "../../productos/domain/producto.ts";

export const CONSUMIDOR_FINAL = "Consumidor final";
export const NOTAS_MAX = 500;

export type EstadoVenta = "registrada" | "anulada";

/**
 * A sold line. Code, name, unit and price are copied from the product at sale
 * time, so the history never changes when the catalog does.
 */
export type LineaVenta = {
  productoId: string;
  codigo: string;
  nombre: string;
  unidad: Unidad;
  precioUnitario: number;
  cantidad: number;
  subtotal: number;
};

export type Venta = {
  id: string;
  /** Consecutive, starting at 1. */
  numero: number;
  /** ISO 8601 timestamp. */
  fecha: string;
  /** null for the final consumer. */
  clienteId: string | null;
  clienteNombre: string;
  lineas: LineaVenta[];
  /** Whole pesos. */
  total: number;
  notas: string;
  estado: EstadoVenta;
  anuladaEn: string | null;
};

export type LineaInput = { productoId: string; cantidad: number };

export type VentaInput = {
  clienteId: string | null;
  lineas: LineaInput[];
  notas: string;
};

export type VentaErrors = {
  general?: string;
  cliente?: string;
  notas?: string;
  /** Messages keyed by productoId. */
  lineas?: Record<string, string>;
};

export function crearLinea(producto: Producto, cantidad: number): LineaVenta {
  return {
    productoId: producto.id,
    codigo: producto.codigo,
    nombre: producto.nombre,
    unidad: producto.unidad,
    precioUnitario: producto.precio,
    cantidad,
    subtotal: producto.precio * cantidad,
  };
}

export function calcularTotal(lineas: readonly Pick<LineaVenta, "subtotal">[]): number {
  return lineas.reduce((total, linea) => total + linea.subtotal, 0);
}

/** Returns an error message, or undefined when the quantity can be sold. */
export function validateCantidad(cantidad: number, stock: number): string | undefined {
  if (!Number.isInteger(cantidad) || cantidad < 1) {
    return "La cantidad debe ser un número entero mayor que 0.";
  }
  if (stock === 0) {
    return "El producto está agotado.";
  }
  if (cantidad > stock) {
    return `Solo hay ${stock} disponibles.`;
  }
  return undefined;
}

import type { Producto, TarifaIva, Unidad } from "../../productos/domain/producto.ts";

export const CONSUMIDOR_FINAL = "Consumidor final";
export const NOTAS_MAX = 500;

export type EstadoVenta = "registrada" | "anulada";

/**
 * A sold line. Code, name, unit, price and IVA rate are copied from the product at
 * sale time, so the history never changes when the catalog does. Prices include IVA.
 */
export type LineaVenta = {
  productoId: string;
  codigo: string;
  nombre: string;
  unidad: Unidad;
  precioUnitario: number;
  cantidad: number;
  /** Whole percentage, 0 to 100. */
  descuento: number;
  /** Pesos taken off by the discount. */
  descuentoValor: number;
  /** null on sales saved before IVA rates existed. */
  tarifaIva: TarifaIva | null;
  /** The product's average cost when sold (for margins); null if unknown then. */
  costoUnitario: number | null;
  /** What the line charges: price × quantity − discount, IVA included. */
  subtotal: number;
};

/** IVA included in the sale, per rate: base + iva = what was charged at that rate. */
export type DesgloseIva = { tarifa: TarifaIva; base: number; iva: number };

export type TotalesVenta = {
  /** Price × quantity of every line, before discounts. */
  subtotal: number;
  descuentoTotal: number;
  impuestos: DesgloseIva[];
  total: number;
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
  /** Whole pesos, before discounts. */
  subtotal: number;
  descuentoTotal: number;
  /** null on sales saved before IVA rates existed. */
  impuestos: DesgloseIva[] | null;
  /** Whole pesos, what the client paid. */
  total: number;
  notas: string;
  estado: EstadoVenta;
  anuladaEn: string | null;
};

export type LineaInput = {
  productoId: string;
  cantidad: number;
  /** Whole percentage; 0 when omitted. */
  descuento?: number;
};

export type VentaInput = {
  clienteId: string | null;
  lineas: LineaInput[];
  notas: string;
};

export type VentaErrors = {
  general?: string;
  cliente?: string;
  notas?: string;
  /** Quantity messages keyed by productoId. */
  lineas?: Record<string, string>;
  /** Discount messages keyed by productoId. */
  descuentos?: Record<string, string>;
};

export function crearLinea(producto: Producto, cantidad: number, descuento = 0): LineaVenta {
  const bruto = producto.precio * cantidad;
  const descuentoValor = Math.round((bruto * descuento) / 100);
  return {
    productoId: producto.id,
    codigo: producto.codigo,
    nombre: producto.nombre,
    unidad: producto.unidad,
    precioUnitario: producto.precio,
    cantidad,
    descuento,
    descuentoValor,
    tarifaIva: producto.tarifaIva,
    costoUnitario: producto.costo > 0 ? producto.costo : null,
    subtotal: bruto - descuentoValor,
  };
}

export function calcularTotal(lineas: readonly Pick<LineaVenta, "subtotal">[]): number {
  return lineas.reduce((total, linea) => total + linea.subtotal, 0);
}

/**
 * Totals of a sale. Prices include IVA, so the IVA of each rate is taken out of
 * what was charged at that rate: base = total / (1 + rate), rounded once per rate.
 */
export function calcularTotales(lineas: readonly LineaVenta[]): TotalesVenta {
  const porTarifa = new Map<TarifaIva, number>();
  for (const linea of lineas) {
    const tarifa = linea.tarifaIva ?? 0;
    porTarifa.set(tarifa, (porTarifa.get(tarifa) ?? 0) + linea.subtotal);
  }
  const impuestos = [...porTarifa]
    .sort(([a], [b]) => b - a)
    .map(([tarifa, total]) => {
      const base = Math.round((total * 100) / (100 + tarifa));
      return { tarifa, base, iva: total - base };
    });
  return {
    subtotal: lineas.reduce((sum, l) => sum + l.precioUnitario * l.cantidad, 0),
    descuentoTotal: lineas.reduce((sum, l) => sum + l.descuentoValor, 0),
    impuestos,
    total: calcularTotal(lineas),
  };
}

/** Returns an error message, or undefined when the discount is a whole 0–100 percentage. */
export function validateDescuento(descuento: number): string | undefined {
  return Number.isInteger(descuento) && descuento >= 0 && descuento <= 100
    ? undefined
    : "El descuento debe ser un número entero entre 0 y 100.";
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

/** Receipt number: the sale number padded to six digits (2 → "000002"). */
export function numeroComprobante(numero: number): string {
  return String(numero).padStart(6, "0");
}

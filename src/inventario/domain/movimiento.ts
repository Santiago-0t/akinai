import type { Producto, Unidad } from "../../productos/domain/producto.ts";

/**
 * Why a product's stock changed: its initial stock, a manual entry, a manual
 * adjustment after a count, a sale or its cancellation, a purchase or its cancellation.
 */
export type TipoMovimiento =
  | "inicial"
  | "entrada"
  | "ajuste"
  | "venta"
  | "anulacion"
  | "compra"
  | "anulacion-compra";

/** One stock change. Code, name and unit are copied so the history survives catalog edits. */
export type Movimiento = {
  id: string;
  productoId: string;
  codigo: string;
  nombre: string;
  unidad: Unidad;
  /** ISO 8601 timestamp. */
  fecha: string;
  tipo: TipoMovimiento;
  /** Signed change: positive adds stock, negative takes it out. */
  cantidad: number;
  stockAnterior: number;
  stockNuevo: number;
  /** Required for entries and adjustments; the supplier's name for purchases; empty otherwise. */
  motivo: string;
  /** Sale behind a sale or cancellation movement. */
  ventaNumero: number | null;
  /** Purchase behind a purchase or purchase-cancellation movement. */
  compraNumero: number | null;
};

export type MovimientoDatos = {
  tipo: TipoMovimiento;
  stockNuevo: number;
  motivo?: string;
  ventaNumero?: number | null;
  compraNumero?: number | null;
};

export type EntradaInput = { cantidad: string; motivo: string };
export type AjusteInput = { stock: string; motivo: string };
export type EntradaErrors = Partial<Record<keyof EntradaInput | "general", string>>;
export type AjusteErrors = Partial<Record<keyof AjusteInput | "general", string>>;

export const MOTIVO_MAX = 200;

const ENTERO = /^\d+$/;

/** The product with its new stock, and the movement that records the change. */
export function aplicarMovimiento(
  producto: Producto,
  { tipo, stockNuevo, motivo = "", ventaNumero = null, compraNumero = null }: MovimientoDatos,
  id: string,
  fecha: string,
): { producto: Producto; movimiento: Movimiento } {
  return {
    producto: { ...producto, stock: stockNuevo },
    movimiento: {
      id,
      productoId: producto.id,
      codigo: producto.codigo,
      nombre: producto.nombre,
      unidad: producto.unidad,
      fecha,
      tipo,
      cantidad: stockNuevo - producto.stock,
      stockAnterior: producto.stock,
      stockNuevo,
      motivo: motivo.trim(),
      ventaNumero,
      compraNumero,
    },
  };
}

function validateMotivo(motivo: string): string | undefined {
  const trimmed = motivo.trim();
  if (!trimmed) {
    return "Indique el motivo del movimiento.";
  }
  if (trimmed.length > MOTIVO_MAX) {
    return `El motivo admite como máximo ${MOTIVO_MAX} caracteres.`;
  }
  return undefined;
}

export function validateEntrada({ cantidad, motivo }: EntradaInput): EntradaErrors {
  const errors: EntradaErrors = {};
  const text = cantidad.trim();
  if (!ENTERO.test(text) || Number(text) < 1) {
    errors.cantidad = "La cantidad debe ser un número entero mayor que 0.";
  }
  const motivoError = validateMotivo(motivo);
  if (motivoError) {
    errors.motivo = motivoError;
  }
  return errors;
}

export function validateAjuste({ stock, motivo }: AjusteInput, stockActual: number): AjusteErrors {
  const errors: AjusteErrors = {};
  const text = stock.trim();
  if (!ENTERO.test(text)) {
    errors.stock = "El stock debe ser un número entero, 0 o mayor.";
  } else if (Number(text) === stockActual) {
    errors.stock = "El stock nuevo es igual al actual.";
  }
  const motivoError = validateMotivo(motivo);
  if (motivoError) {
    errors.motivo = motivoError;
  }
  return errors;
}

/** "Venta #4", "Entrada · Compra a proveedor"… */
export function describirMovimiento({
  tipo,
  motivo,
  ventaNumero,
  compraNumero,
}: Pick<Movimiento, "tipo" | "motivo" | "ventaNumero" | "compraNumero">): string {
  switch (tipo) {
    case "inicial":
      return "Stock inicial";
    case "entrada":
      return `Entrada · ${motivo}`;
    case "ajuste":
      return `Ajuste · ${motivo}`;
    case "venta":
      return `Venta #${ventaNumero}`;
    case "anulacion":
      return `Anulación de la venta #${ventaNumero}`;
    case "compra":
      return motivo ? `Compra #${compraNumero} · ${motivo}` : `Compra #${compraNumero}`;
    case "anulacion-compra":
      return `Anulación de la compra #${compraNumero}`;
  }
}

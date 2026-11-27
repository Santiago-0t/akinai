import { useMemo, useState } from "react";
import type { Producto } from "../../productos/domain/producto.ts";
import {
  calcularTotales,
  crearLinea,
  validateCantidad,
  validateDescuento,
  type LineaVenta,
  type VentaErrors,
  type VentaInput,
} from "../domain/venta.ts";

/** Quantity and discount as typed; an empty discount means 0. */
export type LineaDraft = { productoId: string; cantidad: string; descuento: string };

const parseCantidad = (text: string) => (text.trim() === "" ? Number.NaN : Number(text));
const parseDescuento = (text: string) => (text.trim() === "" ? 0 : Number(text));

/**
 * The sale being put together: client, lines, notes and the errors the service
 * returned. Quantity and discount problems show while typing; the service
 * re-checks everything on submit.
 */
export function useVentaDraft(productos: readonly Producto[]) {
  const [clienteId, setClienteIdState] = useState("");
  const [lineas, setLineas] = useState<LineaDraft[]>([]);
  const [notas, setNotas] = useState("");
  const [errors, setErrors] = useState<VentaErrors>({});

  const catalog = useMemo(() => new Map(productos.map((p) => [p.id, p])), [productos]);

  const lineError = (linea: LineaDraft) => {
    const producto = catalog.get(linea.productoId);
    return (
      errors.lineas?.[linea.productoId] ??
      (producto ? validateCantidad(parseCantidad(linea.cantidad), producto.stock) : undefined)
    );
  };

  const discountError = (linea: LineaDraft) =>
    errors.descuentos?.[linea.productoId] ?? validateDescuento(parseDescuento(linea.descuento));

  // Preview of each line as the sale will store it; an invalid quantity or discount counts as 0.
  const preview = (linea: LineaDraft): LineaVenta | undefined => {
    const producto = catalog.get(linea.productoId);
    if (!producto) {
      return undefined;
    }
    const cantidad = parseCantidad(linea.cantidad);
    const descuento = parseDescuento(linea.descuento);
    return crearLinea(
      producto,
      Number.isInteger(cantidad) && cantidad > 0 ? cantidad : 0,
      validateDescuento(descuento) ? 0 : descuento,
    );
  };

  const totales = calcularTotales(lineas.flatMap((linea) => preview(linea) ?? []));
  const hasLineErrors = lineas.some(
    (linea) => lineError(linea) !== undefined || discountError(linea) !== undefined,
  );

  const clearLineError = (productoId: string) =>
    setErrors(({ lineas: lineErrors, descuentos, general: _general, ...rest }) => {
      const without = (messages?: Record<string, string>) => {
        if (!messages) {
          return undefined;
        }
        const { [productoId]: _cleared, ...others } = messages;
        return Object.keys(others).length > 0 ? others : undefined;
      };
      const remaining = { lineas: without(lineErrors), descuentos: without(descuentos) };
      return {
        ...rest,
        ...(remaining.lineas && { lineas: remaining.lineas }),
        ...(remaining.descuentos && { descuentos: remaining.descuentos }),
      };
    });

  /** Adds one unit: a new line, or one more on the product's existing line. */
  const agregar = (productoId: string) => {
    setLineas((current) =>
      current.some((l) => l.productoId === productoId)
        ? current.map((l) =>
            l.productoId === productoId
              ? { ...l, cantidad: String((parseCantidad(l.cantidad) || 0) + 1) }
              : l,
          )
        : [...current, { productoId, cantidad: "1", descuento: "" }],
    );
    clearLineError(productoId);
  };

  const setLinea = (productoId: string, change: Partial<LineaDraft>) => {
    setLineas((current) => current.map((l) => (l.productoId === productoId ? { ...l, ...change } : l)));
    clearLineError(productoId);
  };

  const quitar = (productoId: string) => {
    setLineas((current) => current.filter((l) => l.productoId !== productoId));
    clearLineError(productoId);
  };

  const setClienteId = (id: string) => {
    setClienteIdState(id);
    setErrors(({ cliente: _cleared, ...rest }) => rest);
  };

  /** Units of a product already in the sale (0 when it is not). */
  const cantidadEn = (productoId: string) => {
    const cantidad = parseCantidad(lineas.find((l) => l.productoId === productoId)?.cantidad ?? "");
    return Number.isInteger(cantidad) && cantidad > 0 ? cantidad : 0;
  };

  const toInput = (): VentaInput => ({
    clienteId: clienteId || null,
    lineas: lineas.map((l) => ({
      productoId: l.productoId,
      cantidad: parseCantidad(l.cantidad),
      descuento: parseDescuento(l.descuento),
    })),
    notas,
  });

  return {
    catalog,
    clienteId,
    setClienteId,
    lineas,
    notas,
    setNotas,
    errors,
    setErrors,
    agregar,
    setLinea,
    quitar,
    lineError,
    discountError,
    preview,
    totales,
    hasLineErrors,
    cantidadEn,
    toInput,
  };
}

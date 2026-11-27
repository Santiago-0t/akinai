import type { Producto } from "../../productos/domain/producto.ts";
import type { ProductoRepository } from "../../productos/domain/productoRepository.ts";
import {
  aplicarMovimiento,
  validateAjuste,
  validateEntrada,
  type AjusteErrors,
  type AjusteInput,
  type EntradaErrors,
  type EntradaInput,
  type Movimiento,
  type MovimientoDatos,
} from "../domain/movimiento.ts";
import type { MovimientoRepository } from "../domain/movimientoRepository.ts";

type Ok = { ok: true; producto: Producto; movimiento: Movimiento };
export type EntradaResult = Ok | { ok: false; errors: EntradaErrors };
export type AjusteResult = Ok | { ok: false; errors: AjusteErrors };

export type InventarioService = {
  historial(productoId: string): Promise<Movimiento[]>;
  registrarEntrada(productoId: string, input: EntradaInput): Promise<EntradaResult>;
  ajustarStock(productoId: string, input: AjusteInput): Promise<AjusteResult>;
};

type Repositories = { productos: ProductoRepository; movimientos: MovimientoRepository };

const PRODUCTO_NO_EXISTE = "El producto ya no existe.";

const newestFirst = (a: Movimiento, b: Movimiento) => b.fecha.localeCompare(a.fecha);

/**
 * Changes a product's stock and records why, in that order. Sales, cancellations,
 * new products and manual movements all go through here.
 */
export async function moverStock(
  { productos, movimientos }: Repositories,
  producto: Producto,
  datos: MovimientoDatos,
  id: string,
  fecha: string,
): Promise<Ok> {
  const result = aplicarMovimiento(producto, datos, id, fecha);
  await productos.save(result.producto);
  await movimientos.save(result.movimiento);
  return { ok: true, ...result };
}

export function createInventarioService(
  repositories: Repositories,
  newId: () => string = () => crypto.randomUUID(),
  now: () => Date = () => new Date(),
): InventarioService {
  const find = async (id: string) => (await repositories.productos.findAll()).find((p) => p.id === id);

  async function historial(productoId: string) {
    return (await repositories.movimientos.findAll())
      .filter((m) => m.productoId === productoId)
      // Stored oldest first: reversing keeps movements of the same instant newest first too.
      .reverse()
      .sort(newestFirst);
  }

  async function registrarEntrada(productoId: string, input: EntradaInput): Promise<EntradaResult> {
    const producto = await find(productoId);
    if (!producto) {
      return { ok: false, errors: { general: PRODUCTO_NO_EXISTE } };
    }
    const errors = validateEntrada(input);
    if (Object.keys(errors).length > 0) {
      return { ok: false, errors };
    }
    const stockNuevo = producto.stock + Number(input.cantidad.trim());
    return moverStock(
      repositories,
      producto,
      { tipo: "entrada", stockNuevo, motivo: input.motivo },
      newId(),
      now().toISOString(),
    );
  }

  async function ajustarStock(productoId: string, input: AjusteInput): Promise<AjusteResult> {
    const producto = await find(productoId);
    if (!producto) {
      return { ok: false, errors: { general: PRODUCTO_NO_EXISTE } };
    }
    const errors = validateAjuste(input, producto.stock);
    if (Object.keys(errors).length > 0) {
      return { ok: false, errors };
    }
    return moverStock(
      repositories,
      producto,
      { tipo: "ajuste", stockNuevo: Number(input.stock.trim()), motivo: input.motivo },
      newId(),
      now().toISOString(),
    );
  }

  return { historial, registrarEntrada, ajustarStock };
}

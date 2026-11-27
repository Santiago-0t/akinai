import { moverStock } from "../../inventario/application/inventarioService.ts";
import type { MovimientoRepository } from "../../inventario/domain/movimientoRepository.ts";
import { compareText, matchesQuery } from "../../shared/text.ts";
import {
  estadoStock,
  normalizeProductoInput,
  validateProducto,
  type Producto,
  type ProductoData,
  type ProductoErrors,
  type ProductoInput,
} from "../domain/producto.ts";
import type { ProductoRepository } from "../domain/productoRepository.ts";

export type SaveProductoResult =
  | { ok: true; producto: Producto }
  | { ok: false; errors: ProductoErrors };

export type ProductoService = {
  list(): Promise<Producto[]>;
  create(input: ProductoInput): Promise<SaveProductoResult>;
  update(id: string, input: ProductoInput): Promise<SaveProductoResult>;
  remove(id: string): Promise<void>;
};

const DUPLICATE_CODE = "Ya existe un producto con este código.";

const byName = (a: Producto, b: Producto) => compareText(a.nombre, b.nombre);

function takesCode(productos: Producto[], data: ProductoData, exceptId?: string): boolean {
  return productos.some((p) => p.id !== exceptId && p.codigo === data.codigo);
}

type ProductoServiceOptions = {
  /** Where the initial stock of new products is recorded; without it nothing is recorded. */
  movimientos?: MovimientoRepository;
  newId?: () => string;
  now?: () => Date;
};

export function createProductoService(
  repository: ProductoRepository,
  {
    movimientos,
    newId = () => crypto.randomUUID(),
    now = () => new Date(),
  }: ProductoServiceOptions = {},
): ProductoService {
  async function list() {
    return (await repository.findAll()).sort(byName);
  }

  async function create(input: ProductoInput): Promise<SaveProductoResult> {
    const errors = validateProducto(input);
    if (Object.keys(errors).length > 0) {
      return { ok: false, errors };
    }
    const data = normalizeProductoInput(input);
    if (takesCode(await repository.findAll(), data)) {
      return { ok: false, errors: { codigo: DUPLICATE_CODE } };
    }
    const creadoEn = now().toISOString();
    const producto: Producto = { ...data, id: newId(), creadoEn, costo: 0 };
    if (movimientos && producto.stock > 0) {
      // Saved with 0, then raised to its stock by the "inicial" movement that explains it.
      await moverStock(
        { productos: repository, movimientos },
        { ...producto, stock: 0 },
        { tipo: "inicial", stockNuevo: producto.stock },
        newId(),
        creadoEn,
      );
    } else {
      await repository.save(producto);
    }
    return { ok: true, producto };
  }

  async function update(id: string, input: ProductoInput): Promise<SaveProductoResult> {
    const productos = await repository.findAll();
    const existing = productos.find((p) => p.id === id);
    if (!existing) {
      return { ok: false, errors: { general: "El producto ya no existe." } };
    }
    const errors = validateProducto(input);
    if (Object.keys(errors).length > 0) {
      return { ok: false, errors };
    }
    const data = normalizeProductoInput(input);
    if (takesCode(productos, data, id)) {
      return { ok: false, errors: { codigo: DUPLICATE_CODE } };
    }
    // Stock only changes through inventory movements (entries, adjustments, sales).
    const producto: Producto = { ...existing, ...data, stock: existing.stock };
    await repository.save(producto);
    return { ok: true, producto };
  }

  return { list, create, update, remove: (id) => repository.remove(id) };
}

const needsRestock = (p: Producto) => estadoStock(p) !== "ok";

/** Filters by name, code or category (ignoring case and accents), optionally only low stock. */
export function filterProductos(
  productos: readonly Producto[],
  { query, soloStockBajo }: { query: string; soloStockBajo: boolean },
): Producto[] {
  return productos.filter(
    (p) =>
      (!soloStockBajo || needsRestock(p)) && matchesQuery([p.nombre, p.codigo, p.categoria], query),
  );
}

export function resumenInventario(productos: readonly Producto[]) {
  return { total: productos.length, stockBajo: productos.filter(needsRestock).length };
}

/** Distinct categories, sorted, for the form's suggestions. */
export function categoriasDe(productos: readonly Producto[]): string[] {
  return [...new Set(productos.map((p) => p.categoria).filter(Boolean))].sort(compareText);
}

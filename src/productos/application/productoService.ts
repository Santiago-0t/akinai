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

export function createProductoService(
  repository: ProductoRepository,
  newId: () => string = () => crypto.randomUUID(),
  now: () => Date = () => new Date(),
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
    const producto: Producto = { ...data, id: newId(), creadoEn: now().toISOString() };
    await repository.save(producto);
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
    const producto: Producto = { ...existing, ...data };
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

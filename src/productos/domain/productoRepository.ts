import type { Producto } from "./producto.ts";

/** Port for product persistence; async so an HTTP adapter can replace localStorage later. */
export interface ProductoRepository {
  findAll(): Promise<Producto[]>;
  save(producto: Producto): Promise<void>;
  remove(id: string): Promise<void>;
}

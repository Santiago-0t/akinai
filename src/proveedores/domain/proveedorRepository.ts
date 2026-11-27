import type { Proveedor } from "./proveedor.ts";

/** Port for supplier persistence; async so an HTTP adapter can replace localStorage later. */
export interface ProveedorRepository {
  findAll(): Promise<Proveedor[]>;
  save(proveedor: Proveedor): Promise<void>;
  remove(id: string): Promise<void>;
}

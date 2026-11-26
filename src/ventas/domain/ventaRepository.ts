import type { Venta } from "./venta.ts";

/** Port for sale persistence; sales are never deleted, only voided. */
export interface VentaRepository {
  findAll(): Promise<Venta[]>;
  save(venta: Venta): Promise<void>;
}

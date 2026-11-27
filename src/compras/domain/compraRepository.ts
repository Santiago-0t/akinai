import type { Compra } from "./compra.ts";

/** Port for purchase persistence; purchases are never deleted, only cancelled. */
export interface CompraRepository {
  findAll(): Promise<Compra[]>;
  save(compra: Compra): Promise<void>;
}

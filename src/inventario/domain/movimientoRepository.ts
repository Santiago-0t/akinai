import type { Movimiento } from "./movimiento.ts";

/** Port for the stock history; movements are only ever added. */
export interface MovimientoRepository {
  findAll(): Promise<Movimiento[]>;
  save(movimiento: Movimiento): Promise<void>;
}

import { LocalStorageRepository, type KeyValueStorage } from "../../shared/localStorageRepository.ts";
import type { Movimiento } from "../domain/movimiento.ts";
import type { MovimientoRepository } from "../domain/movimientoRepository.ts";

export class LocalStorageMovimientoRepository
  extends LocalStorageRepository<Movimiento>
  implements MovimientoRepository
{
  constructor(storage?: KeyValueStorage) {
    super("akinai.movimientos", storage);
  }

  /** Movements saved before purchases existed have no purchase number. */
  override async findAll(): Promise<Movimiento[]> {
    return (await super.findAll()).map((movimiento) => ({
      ...movimiento,
      compraNumero: movimiento.compraNumero ?? null,
    }));
  }
}

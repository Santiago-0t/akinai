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
}

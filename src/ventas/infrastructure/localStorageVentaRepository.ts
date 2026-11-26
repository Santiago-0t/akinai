import { LocalStorageRepository, type KeyValueStorage } from "../../shared/localStorageRepository.ts";
import type { Venta } from "../domain/venta.ts";
import type { VentaRepository } from "../domain/ventaRepository.ts";

export class LocalStorageVentaRepository
  extends LocalStorageRepository<Venta>
  implements VentaRepository
{
  constructor(storage?: KeyValueStorage) {
    super("akinai.ventas", storage);
  }
}

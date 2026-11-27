import { LocalStorageRepository, type KeyValueStorage } from "../../shared/localStorageRepository.ts";
import type { Compra } from "../domain/compra.ts";
import type { CompraRepository } from "../domain/compraRepository.ts";

export class LocalStorageCompraRepository extends LocalStorageRepository<Compra> implements CompraRepository {
  constructor(storage?: KeyValueStorage) {
    super("akinai.compras", storage);
  }
}

import { LocalStorageRepository, type KeyValueStorage } from "../../shared/localStorageRepository.ts";
import type { Producto } from "../domain/producto.ts";
import type { ProductoRepository } from "../domain/productoRepository.ts";

export class LocalStorageProductoRepository
  extends LocalStorageRepository<Producto>
  implements ProductoRepository
{
  constructor(storage?: KeyValueStorage) {
    super("akinai.productos", storage);
  }
}

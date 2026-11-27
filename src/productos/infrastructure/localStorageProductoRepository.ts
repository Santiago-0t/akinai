import { LocalStorageRepository, type KeyValueStorage } from "../../shared/localStorageRepository.ts";
import { TARIFA_IVA_DEFAULT, isTarifaIva, type Producto } from "../domain/producto.ts";
import type { ProductoRepository } from "../domain/productoRepository.ts";

export class LocalStorageProductoRepository
  extends LocalStorageRepository<Producto>
  implements ProductoRepository
{
  constructor(storage?: KeyValueStorage) {
    super("akinai.productos", storage);
  }

  /** Products saved before IVA rates existed read as 19 %. */
  override async findAll(): Promise<Producto[]> {
    return (await super.findAll()).map((producto) =>
      isTarifaIva(producto.tarifaIva) ? producto : { ...producto, tarifaIva: TARIFA_IVA_DEFAULT },
    );
  }
}

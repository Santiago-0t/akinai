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

  /** Products saved before IVA rates read as 19 %; before costs, with cost 0 (unknown). */
  override async findAll(): Promise<Producto[]> {
    return (await super.findAll()).map((producto) => ({
      ...producto,
      tarifaIva: isTarifaIva(producto.tarifaIva) ? producto.tarifaIva : TARIFA_IVA_DEFAULT,
      costo: typeof producto.costo === "number" && producto.costo >= 0 ? producto.costo : 0,
    }));
  }
}

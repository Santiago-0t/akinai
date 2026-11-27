import { LocalStorageRepository, type KeyValueStorage } from "../../shared/localStorageRepository.ts";
import type { Proveedor } from "../domain/proveedor.ts";
import type { ProveedorRepository } from "../domain/proveedorRepository.ts";

export class LocalStorageProveedorRepository
  extends LocalStorageRepository<Proveedor>
  implements ProveedorRepository
{
  constructor(storage?: KeyValueStorage) {
    super("akinai.proveedores", storage);
  }
}

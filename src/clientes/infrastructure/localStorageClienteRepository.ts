import { LocalStorageRepository, type KeyValueStorage } from "../../shared/localStorageRepository.ts";
import type { Cliente } from "../domain/cliente.ts";
import type { ClienteRepository } from "../domain/clienteRepository.ts";

export class LocalStorageClienteRepository
  extends LocalStorageRepository<Cliente>
  implements ClienteRepository
{
  constructor(storage?: KeyValueStorage) {
    super("akinai.clientes", storage);
  }
}

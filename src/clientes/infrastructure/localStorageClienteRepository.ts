import type { Cliente } from "../domain/cliente.ts";
import type { ClienteRepository } from "../domain/clienteRepository.ts";

const STORAGE_KEY = "akinai.clientes";

type KeyValueStorage = Pick<Storage, "getItem" | "setItem">;

/** Stores every client as one JSON array under a single key. */
export class LocalStorageClienteRepository implements ClienteRepository {
  private readonly storage: KeyValueStorage;

  constructor(storage: KeyValueStorage = window.localStorage) {
    this.storage = storage;
  }

  async findAll(): Promise<Cliente[]> {
    return this.read();
  }

  async save(cliente: Cliente): Promise<void> {
    const clientes = this.read();
    const index = clientes.findIndex((c) => c.id === cliente.id);
    if (index === -1) {
      clientes.push(cliente);
    } else {
      clientes[index] = cliente;
    }
    this.write(clientes);
  }

  async remove(id: string): Promise<void> {
    this.write(this.read().filter((c) => c.id !== id));
  }

  private read(): Cliente[] {
    const raw = this.storage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as Cliente[]) : [];
    } catch {
      return [];
    }
  }

  private write(clientes: Cliente[]): void {
    this.storage.setItem(STORAGE_KEY, JSON.stringify(clientes));
  }
}

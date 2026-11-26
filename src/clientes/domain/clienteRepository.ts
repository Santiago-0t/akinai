import type { Cliente } from "./cliente.ts";

/**
 * Port for client persistence. It is async so a future HTTP adapter can replace
 * the localStorage one without touching the application layer.
 */
export interface ClienteRepository {
  findAll(): Promise<Cliente[]>;
  save(cliente: Cliente): Promise<void>;
  remove(id: string): Promise<void>;
}

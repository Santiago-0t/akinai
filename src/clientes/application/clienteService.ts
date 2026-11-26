import {
  foldText,
  normalizeClienteInput,
  validateCliente,
  type Cliente,
  type ClienteErrors,
  type ClienteInput,
} from "../domain/cliente.ts";
import type { ClienteRepository } from "../domain/clienteRepository.ts";

export type SaveResult = { ok: true; cliente: Cliente } | { ok: false; errors: ClienteErrors };

export type ClienteService = {
  list(): Promise<Cliente[]>;
  create(input: ClienteInput): Promise<SaveResult>;
  update(id: string, input: ClienteInput): Promise<SaveResult>;
  remove(id: string): Promise<void>;
};

const DUPLICATE_DOCUMENT = "Ya existe un cliente con este documento.";

const byName = (a: Cliente, b: Cliente) =>
  foldText(a.nombre).localeCompare(foldText(b.nombre), "es");

function takesDocument(clientes: Cliente[], input: ClienteInput, exceptId?: string): boolean {
  return clientes.some(
    (c) =>
      c.id !== exceptId &&
      c.tipoDocumento === input.tipoDocumento &&
      c.numeroDocumento === input.numeroDocumento,
  );
}

export function createClienteService(
  repository: ClienteRepository,
  newId: () => string = () => crypto.randomUUID(),
  now: () => Date = () => new Date(),
): ClienteService {
  async function list() {
    return (await repository.findAll()).sort(byName);
  }

  async function create(raw: ClienteInput): Promise<SaveResult> {
    const errors = validateCliente(raw);
    if (Object.keys(errors).length > 0) {
      return { ok: false, errors };
    }
    const input = normalizeClienteInput(raw);
    if (takesDocument(await repository.findAll(), input)) {
      return { ok: false, errors: { numeroDocumento: DUPLICATE_DOCUMENT } };
    }
    const cliente: Cliente = { ...input, id: newId(), creadoEn: now().toISOString() };
    await repository.save(cliente);
    return { ok: true, cliente };
  }

  async function update(id: string, raw: ClienteInput): Promise<SaveResult> {
    const clientes = await repository.findAll();
    const existing = clientes.find((c) => c.id === id);
    if (!existing) {
      return { ok: false, errors: { general: "El cliente ya no existe." } };
    }
    const errors = validateCliente(raw);
    if (Object.keys(errors).length > 0) {
      return { ok: false, errors };
    }
    const input = normalizeClienteInput(raw);
    if (takesDocument(clientes, input, id)) {
      return { ok: false, errors: { numeroDocumento: DUPLICATE_DOCUMENT } };
    }
    const cliente: Cliente = { ...existing, ...input };
    await repository.save(cliente);
    return { ok: true, cliente };
  }

  return { list, create, update, remove: (id) => repository.remove(id) };
}

/** Filters by name, document, email or city, ignoring case and accents. */
export function searchClientes(clientes: readonly Cliente[], query: string): Cliente[] {
  const needle = foldText(query.trim());
  if (!needle) {
    return [...clientes];
  }
  return clientes.filter((c) =>
    [c.nombre, c.numeroDocumento, c.email, c.ciudad].some((field) =>
      foldText(field).includes(needle),
    ),
  );
}

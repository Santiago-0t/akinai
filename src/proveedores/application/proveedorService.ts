import { compareText, matchesQuery } from "../../shared/text.ts";
import {
  normalizeProveedorInput,
  validateProveedor,
  type Proveedor,
  type ProveedorErrors,
  type ProveedorInput,
} from "../domain/proveedor.ts";
import type { ProveedorRepository } from "../domain/proveedorRepository.ts";

export type SaveProveedorResult =
  | { ok: true; proveedor: Proveedor }
  | { ok: false; errors: ProveedorErrors };

export type ProveedorService = {
  list(): Promise<Proveedor[]>;
  create(input: ProveedorInput): Promise<SaveProveedorResult>;
  update(id: string, input: ProveedorInput): Promise<SaveProveedorResult>;
  remove(id: string): Promise<void>;
};

const DUPLICATE_DOCUMENT = "Ya existe un proveedor con este documento.";

const byName = (a: Proveedor, b: Proveedor) => compareText(a.nombre, b.nombre);

function takesDocument(proveedores: Proveedor[], input: ProveedorInput, exceptId?: string): boolean {
  return proveedores.some(
    (p) =>
      p.id !== exceptId &&
      p.tipoDocumento === input.tipoDocumento &&
      p.numeroDocumento === input.numeroDocumento,
  );
}

export function createProveedorService(
  repository: ProveedorRepository,
  newId: () => string = () => crypto.randomUUID(),
  now: () => Date = () => new Date(),
): ProveedorService {
  async function list() {
    return (await repository.findAll()).sort(byName);
  }

  async function create(raw: ProveedorInput): Promise<SaveProveedorResult> {
    const errors = validateProveedor(raw);
    if (Object.keys(errors).length > 0) {
      return { ok: false, errors };
    }
    const input = normalizeProveedorInput(raw);
    if (takesDocument(await repository.findAll(), input)) {
      return { ok: false, errors: { numeroDocumento: DUPLICATE_DOCUMENT } };
    }
    const proveedor: Proveedor = { ...input, id: newId(), creadoEn: now().toISOString() };
    await repository.save(proveedor);
    return { ok: true, proveedor };
  }

  async function update(id: string, raw: ProveedorInput): Promise<SaveProveedorResult> {
    const proveedores = await repository.findAll();
    const existing = proveedores.find((p) => p.id === id);
    if (!existing) {
      return { ok: false, errors: { general: "El proveedor ya no existe." } };
    }
    const errors = validateProveedor(raw);
    if (Object.keys(errors).length > 0) {
      return { ok: false, errors };
    }
    const input = normalizeProveedorInput(raw);
    if (takesDocument(proveedores, input, id)) {
      return { ok: false, errors: { numeroDocumento: DUPLICATE_DOCUMENT } };
    }
    const proveedor: Proveedor = { ...existing, ...input };
    await repository.save(proveedor);
    return { ok: true, proveedor };
  }

  return { list, create, update, remove: (id) => repository.remove(id) };
}

/** Filters by name, document, contact person, email or city, ignoring case and accents. */
export function searchProveedores(proveedores: readonly Proveedor[], query: string): Proveedor[] {
  return proveedores.filter((p) =>
    matchesQuery([p.nombre, p.numeroDocumento, p.contacto, p.email, p.ciudad], query),
  );
}

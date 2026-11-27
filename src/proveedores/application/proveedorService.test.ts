import { beforeEach, describe, expect, it } from "vitest";
import type { ProveedorInput } from "../domain/proveedor.ts";
import { LocalStorageProveedorRepository } from "../infrastructure/localStorageProveedorRepository.ts";
import { createProveedorService, searchProveedores, type ProveedorService } from "./proveedorService.ts";

class MemoryStorage implements Pick<Storage, "getItem" | "setItem"> {
  readonly data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

const input = (overrides: Partial<ProveedorInput> = {}): ProveedorInput => ({
  nombre: "Papelería Central S.A.S.",
  tipoDocumento: "NIT",
  numeroDocumento: "900555123-4",
  contacto: "Laura Gómez",
  email: "",
  telefono: "",
  ciudad: "Medellín",
  notas: "",
  ...overrides,
});

let storage: MemoryStorage;
let service: ProveedorService;

beforeEach(() => {
  storage = new MemoryStorage();
  service = createProveedorService(new LocalStorageProveedorRepository(storage), () => "s1", () => new Date("2026-11-27T10:00:00.000Z"));
});

describe("proveedorService", () => {
  it("creates a supplier with normalised fields under its own storage key", async () => {
    const result = await service.create(input({ contacto: " Laura Gómez " }));

    expect(result).toEqual({
      ok: true,
      proveedor: { ...input(), id: "s1", creadoEn: "2026-11-27T10:00:00.000Z" },
    });
    expect([...storage.data.keys()]).toEqual(["akinai.proveedores"]);
  });

  it("rejects an invalid supplier without saving it", async () => {
    expect(await service.create(input({ nombre: "" }))).toEqual({
      ok: false,
      errors: { nombre: "El nombre es obligatorio." },
    });
    expect(await service.list()).toEqual([]);
  });

  it("rejects a document already used by another supplier", async () => {
    await service.create(input());

    expect(await service.create(input({ nombre: "Otra" }))).toEqual({
      ok: false,
      errors: { numeroDocumento: "Ya existe un proveedor con este documento." },
    });
  });

  it("updates and removes a supplier", async () => {
    await service.create(input());

    const updated = await service.update("s1", input({ contacto: "Pedro Ruiz" }));
    expect(updated.ok && updated.proveedor.contacto).toBe("Pedro Ruiz");

    await service.remove("s1");
    expect(await service.list()).toEqual([]);
  });

  it("reports an update of a supplier that no longer exists", async () => {
    expect(await service.update("missing", input())).toEqual({
      ok: false,
      errors: { general: "El proveedor ya no existe." },
    });
  });
});

describe("searchProveedores", () => {
  it("matches name, document, contact and city ignoring accents", async () => {
    const proveedores = [
      { ...input(), id: "a", creadoEn: "" },
      { ...input({ nombre: "Distribuidora Andina", numeroDocumento: "800111222-3", contacto: "Pedro Ruiz", ciudad: "Cali" }), id: "b", creadoEn: "" },
    ];

    expect(searchProveedores(proveedores, "pedro").map((p) => p.id)).toEqual(["b"]);
    expect(searchProveedores(proveedores, "medellin").map((p) => p.id)).toEqual(["a"]);
    expect(searchProveedores(proveedores, "800111").map((p) => p.id)).toEqual(["b"]);
  });
});

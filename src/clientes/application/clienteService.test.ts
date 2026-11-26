import { beforeEach, describe, expect, it } from "vitest";
import type { ClienteInput } from "../domain/cliente.ts";
import { LocalStorageClienteRepository } from "../infrastructure/localStorageClienteRepository.ts";
import { createClienteService, type ClienteService } from "./clienteService.ts";

class MemoryStorage implements Pick<Storage, "getItem" | "setItem"> {
  readonly data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

const input = (overrides: Partial<ClienteInput> = {}): ClienteInput => ({
  nombre: "Café Altamira",
  tipoDocumento: "NIT",
  numeroDocumento: "800555111-2",
  email: "",
  telefono: "",
  ciudad: "Bogotá",
  notas: "",
  ...overrides,
});

let storage: MemoryStorage;
let service: ClienteService;

beforeEach(() => {
  storage = new MemoryStorage();
  service = createClienteService(new LocalStorageClienteRepository(storage));
});

describe("clienteService", () => {
  it("starts with no clients", async () => {
    expect(await service.list()).toEqual([]);
  });

  it("creates a client with trimmed fields, an id and a creation date", async () => {
    const result = await service.create(input({ nombre: "  Café Altamira  ", ciudad: " Bogotá " }));

    expect(result.ok).toBe(true);
    const [cliente] = await service.list();
    expect(cliente).toMatchObject({ nombre: "Café Altamira", ciudad: "Bogotá" });
    expect(cliente.id).toEqual(expect.any(String));
    expect(Number.isNaN(Date.parse(cliente.creadoEn))).toBe(false);
  });

  it("persists clients so a new service over the same storage sees them", async () => {
    await service.create(input());

    const reopened = createClienteService(new LocalStorageClienteRepository(storage));
    expect((await reopened.list()).map((c) => c.nombre)).toEqual(["Café Altamira"]);
  });

  it("lists clients sorted by name, ignoring case and accents", async () => {
    await service.create(input({ nombre: "zapatería Luna", numeroDocumento: "1" }));
    await service.create(input({ nombre: "Ánfora Café", numeroDocumento: "2" }));
    await service.create(input({ nombre: "Bodega Sur", numeroDocumento: "3" }));

    expect((await service.list()).map((c) => c.nombre)).toEqual([
      "Ánfora Café",
      "Bodega Sur",
      "zapatería Luna",
    ]);
  });

  it("rejects an invalid client without saving it", async () => {
    const result = await service.create(input({ nombre: "" }));

    expect(result).toEqual({ ok: false, errors: { nombre: "El nombre es obligatorio." } });
    expect(await service.list()).toEqual([]);
  });

  it("rejects a duplicate document of the same type", async () => {
    await service.create(input());
    const result = await service.create(input({ nombre: "Otro", numeroDocumento: "800555111-2" }));

    expect(result).toEqual({
      ok: false,
      errors: { numeroDocumento: "Ya existe un cliente con este documento." },
    });
    expect(await service.list()).toHaveLength(1);
  });

  it("treats the same number under another document type as a different client", async () => {
    await service.create(input({ tipoDocumento: "CC", numeroDocumento: "123456" }));
    const result = await service.create(input({ tipoDocumento: "CE", numeroDocumento: "123456" }));

    expect(result.ok).toBe(true);
  });

  it("updates a client and keeps its id and creation date", async () => {
    await service.create(input());
    const [original] = await service.list();

    const result = await service.update(original.id, input({ telefono: "604 444 5555" }));

    expect(result.ok).toBe(true);
    const [updated] = await service.list();
    expect(updated).toEqual({ ...original, telefono: "604 444 5555" });
  });

  it("lets a client keep its own document when updating", async () => {
    await service.create(input());
    const [original] = await service.list();

    expect((await service.update(original.id, input({ nombre: "Café Altamira SAS" }))).ok).toBe(
      true,
    );
  });

  it("rejects an update that takes another client's document", async () => {
    await service.create(input({ numeroDocumento: "1" }));
    await service.create(input({ nombre: "Bodega Sur", numeroDocumento: "2" }));
    const bodega = (await service.list()).find((c) => c.nombre === "Bodega Sur")!;

    const result = await service.update(bodega.id, input({ nombre: "Bodega Sur", numeroDocumento: "1" }));

    expect(result).toEqual({
      ok: false,
      errors: { numeroDocumento: "Ya existe un cliente con este documento." },
    });
  });

  it("reports an update of a client that no longer exists", async () => {
    expect(await service.update("missing", input())).toEqual({
      ok: false,
      errors: { general: "El cliente ya no existe." },
    });
  });

  it("removes a client", async () => {
    await service.create(input());
    const [cliente] = await service.list();

    await service.remove(cliente.id);

    expect(await service.list()).toEqual([]);
  });

  it("ignores corrupt stored data instead of crashing", async () => {
    storage.setItem("akinai.clientes", "{not json");

    expect(await service.list()).toEqual([]);
  });
});

describe("searchClientes", () => {
  it("matches name, document, email and city, ignoring case and accents", async () => {
    await service.create(input({ nombre: "Panadería La Espiga", numeroDocumento: "111", email: "hola@espiga.co", ciudad: "Cali" }));
    await service.create(input({ nombre: "Café Altamira", numeroDocumento: "222", ciudad: "Bogotá" }));
    const clientes = await service.list();
    const { searchClientes } = await import("./clienteService.ts");

    expect(searchClientes(clientes, "panaderia").map((c) => c.numeroDocumento)).toEqual(["111"]);
    expect(searchClientes(clientes, "222").map((c) => c.nombre)).toEqual(["Café Altamira"]);
    expect(searchClientes(clientes, "ESPIGA.CO")).toHaveLength(1);
    expect(searchClientes(clientes, "bogota")).toHaveLength(1);
    expect(searchClientes(clientes, "  ")).toHaveLength(2);
    expect(searchClientes(clientes, "medellín")).toEqual([]);
  });
});

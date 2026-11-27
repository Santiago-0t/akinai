import { beforeEach, describe, expect, it } from "vitest";
import type { ProductoInput } from "../domain/producto.ts";
import { LocalStorageMovimientoRepository } from "../../inventario/infrastructure/localStorageMovimientoRepository.ts";
import { LocalStorageProductoRepository } from "../infrastructure/localStorageProductoRepository.ts";
import {
  createProductoService,
  filterProductos,
  resumenInventario,
  type ProductoService,
} from "./productoService.ts";

class MemoryStorage implements Pick<Storage, "getItem" | "setItem"> {
  readonly data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

const input = (overrides: Partial<ProductoInput> = {}): ProductoInput => ({
  codigo: "CUA-A5",
  nombre: "Cuaderno A5",
  categoria: "Papelería",
  unidad: "und",
  precio: "12500",
  stock: "40",
  stockMinimo: "10",
  descripcion: "",
  tarifaIva: 19,
  ...overrides,
});

let storage: MemoryStorage;
let service: ProductoService;

beforeEach(() => {
  storage = new MemoryStorage();
  service = createProductoService(new LocalStorageProductoRepository(storage), {
    movimientos: new LocalStorageMovimientoRepository(storage),
  });
});

const movimientos = async () => new LocalStorageMovimientoRepository(storage).findAll();

describe("productoService", () => {
  it("starts with no products", async () => {
    expect(await service.list()).toEqual([]);
  });

  it("creates a product with parsed numbers, an id and a creation date", async () => {
    const result = await service.create(input({ precio: "12.500" }));

    expect(result.ok).toBe(true);
    const [producto] = await service.list();
    expect(producto).toMatchObject({ codigo: "CUA-A5", precio: 12500, stock: 40, stockMinimo: 10 });
    expect(producto.id).toEqual(expect.any(String));
    expect(Number.isNaN(Date.parse(producto.creadoEn))).toBe(false);
  });

  it("persists products so a new service over the same storage sees them", async () => {
    await service.create(input());

    const reopened = createProductoService(new LocalStorageProductoRepository(storage));
    expect((await reopened.list()).map((p) => p.codigo)).toEqual(["CUA-A5"]);
  });

  it("keeps clients and products in separate storage keys", async () => {
    await service.create(input());

    // The initial stock goes to the movement history, under its own key.
    expect([...storage.data.keys()].sort()).toEqual(["akinai.movimientos", "akinai.productos"]);
  });

  it("lists products sorted by name, ignoring case and accents", async () => {
    await service.create(input({ codigo: "1", nombre: "tijeras" }));
    await service.create(input({ codigo: "2", nombre: "Álbum" }));
    await service.create(input({ codigo: "3", nombre: "Borrador" }));

    expect((await service.list()).map((p) => p.nombre)).toEqual(["Álbum", "Borrador", "tijeras"]);
  });

  it("rejects an invalid product without saving it", async () => {
    const result = await service.create(input({ precio: "" }));

    expect(result).toEqual({ ok: false, errors: { precio: "El precio es obligatorio." } });
    expect(await service.list()).toEqual([]);
  });

  it("rejects a duplicate code, ignoring case", async () => {
    await service.create(input());
    const result = await service.create(input({ nombre: "Otro", codigo: "cua-a5" }));

    expect(result).toEqual({
      ok: false,
      errors: { codigo: "Ya existe un producto con este código." },
    });
    expect(await service.list()).toHaveLength(1);
  });

  it("updates a product and keeps its id and creation date", async () => {
    await service.create(input());
    const [original] = await service.list();

    const result = await service.update(original.id, input({ nombre: "Cuaderno A5 rayado" }));

    expect(result.ok).toBe(true);
    expect((await service.list())[0]).toEqual({ ...original, nombre: "Cuaderno A5 rayado" });
  });

  it("lets a product keep its own code when updating", async () => {
    await service.create(input());
    const [original] = await service.list();

    expect((await service.update(original.id, input({ nombre: "Cuaderno A5 rayado" }))).ok).toBe(
      true,
    );
  });

  it("rejects an update that takes another product's code", async () => {
    await service.create(input({ codigo: "A" }));
    await service.create(input({ codigo: "B", nombre: "Borrador" }));
    const borrador = (await service.list()).find((p) => p.nombre === "Borrador")!;

    expect(await service.update(borrador.id, input({ codigo: "A", nombre: "Borrador" }))).toEqual({
      ok: false,
      errors: { codigo: "Ya existe un producto con este código." },
    });
  });

  it("reports an update of a product that no longer exists", async () => {
    expect(await service.update("missing", input())).toEqual({
      ok: false,
      errors: { general: "El producto ya no existe." },
    });
  });

  it("removes a product", async () => {
    await service.create(input());
    const [producto] = await service.list();

    await service.remove(producto.id);

    expect(await service.list()).toEqual([]);
  });

  it("reads products saved before IVA rates existed as 19 %", async () => {
    storage.setItem(
      "akinai.productos",
      JSON.stringify([
        {
          id: "old",
          creadoEn: "2026-11-01T00:00:00.000Z",
          codigo: "CUA-A5",
          nombre: "Cuaderno A5",
          categoria: "",
          unidad: "und",
          precio: 12500,
          stock: 40,
          stockMinimo: 10,
          descripcion: "",
        },
      ]),
    );

    expect((await service.list())[0]).toMatchObject({ id: "old", tarifaIva: 19 });
  });

  it("records the initial stock as the product's first movement", async () => {
    const result = await service.create(input({ stock: "40" }));

    expect(await movimientos()).toEqual([
      expect.objectContaining({
        productoId: result.ok ? result.producto.id : "",
        tipo: "inicial",
        cantidad: 40,
        stockAnterior: 0,
        stockNuevo: 40,
      }),
    ]);
  });

  it("records no movement for a product created without stock", async () => {
    await service.create(input({ stock: "" }));

    expect(await movimientos()).toEqual([]);
  });

  it("keeps the stock when updating: it only changes through inventory movements", async () => {
    await service.create(input({ stock: "40" }));
    const [producto] = await service.list();

    const result = await service.update(producto.id, input({ nombre: "Cuaderno A5 rayado", stock: "99" }));

    expect(result.ok && result.producto).toMatchObject({ nombre: "Cuaderno A5 rayado", stock: 40 });
    expect(await movimientos()).toHaveLength(1);
  });

  it("starts new products without a known cost and keeps the cost when updating", async () => {
    await service.create(input());
    const [creado] = await service.list();
    expect(creado.costo).toBe(0);

    await new LocalStorageProductoRepository(storage).save({ ...creado, costo: 1200 });
    const result = await service.update(creado.id, input({ nombre: "Cuaderno A5 rayado" }));

    expect(result.ok && result.producto.costo).toBe(1200);
  });

  it("reads products saved before costs existed with cost 0 (unknown)", async () => {
    storage.setItem(
      "akinai.productos",
      JSON.stringify([{ id: "old", creadoEn: "", codigo: "A", nombre: "A", categoria: "", unidad: "und", precio: 100, stock: 1, stockMinimo: 0, descripcion: "", tarifaIva: 19 }]),
    );

    expect((await service.list())[0].costo).toBe(0);
  });

  it("stores the chosen IVA rate", async () => {
    await service.create(input({ tarifaIva: 5 }));

    expect((await service.list())[0].tarifaIva).toBe(5);
  });

  it("ignores corrupt stored data instead of crashing", async () => {
    storage.setItem("akinai.productos", "{not json");

    expect(await service.list()).toEqual([]);
  });
});

describe("filterProductos", () => {
  it("matches name, code and category ignoring case and accents, and filters low stock", async () => {
    await service.create(input({ codigo: "CUA-A5", nombre: "Cuaderno A5", categoria: "Papelería", stock: "40" }));
    await service.create(input({ codigo: "BOR-01", nombre: "Borrador", categoria: "Útiles", stock: "3" }));
    await service.create(input({ codigo: "TIJ-01", nombre: "Tijeras", categoria: "Útiles", stock: "0" }));
    const productos = await service.list();
    const codes = (query: string, soloStockBajo = false) =>
      filterProductos(productos, { query, soloStockBajo }).map((p) => p.codigo);

    expect(codes("cuaderno")).toEqual(["CUA-A5"]);
    expect(codes("bor-01")).toEqual(["BOR-01"]);
    expect(codes("utiles")).toEqual(["BOR-01", "TIJ-01"]);
    expect(codes("  ")).toEqual(["BOR-01", "CUA-A5", "TIJ-01"]);
    expect(codes("", true)).toEqual(["BOR-01", "TIJ-01"]);
    expect(codes("tijeras", true)).toEqual(["TIJ-01"]);
    expect(codes("cuaderno", true)).toEqual([]);
  });
});

describe("resumenInventario", () => {
  it("counts products and how many need restocking", async () => {
    await service.create(input({ codigo: "A", stock: "40" }));
    await service.create(input({ codigo: "B", stock: "3" }));
    await service.create(input({ codigo: "C", stock: "0" }));

    expect(resumenInventario(await service.list())).toEqual({ total: 3, stockBajo: 2 });
  });
});

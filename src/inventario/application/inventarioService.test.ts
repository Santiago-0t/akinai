import { beforeEach, describe, expect, it } from "vitest";
import type { Producto } from "../../productos/domain/producto.ts";
import { LocalStorageProductoRepository } from "../../productos/infrastructure/localStorageProductoRepository.ts";
import { LocalStorageMovimientoRepository } from "../infrastructure/localStorageMovimientoRepository.ts";
import { createInventarioService, type InventarioService } from "./inventarioService.ts";

class MemoryStorage implements Pick<Storage, "getItem" | "setItem"> {
  readonly data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

const cuaderno: Producto = {
  id: "p1",
  creadoEn: "2026-11-01T00:00:00.000Z",
  codigo: "CUA-A5",
  nombre: "Cuaderno A5",
  categoria: "",
  unidad: "und",
  precio: 12500,
  stock: 40,
  stockMinimo: 10,
  descripcion: "",
  tarifaIva: 19,
  costo: 0,
};

let storage: MemoryStorage;
let productos: LocalStorageProductoRepository;
let service: InventarioService;
let clock: Date;

const stockOf = async (id: string) => (await productos.findAll()).find((p) => p.id === id)?.stock;

beforeEach(async () => {
  storage = new MemoryStorage();
  productos = new LocalStorageProductoRepository(storage);
  let nextId = 0;
  clock = new Date("2026-11-27T10:00:00.000Z");
  service = createInventarioService(
    { productos, movimientos: new LocalStorageMovimientoRepository(storage) },
    () => `m${++nextId}`,
    () => clock,
  );
  await productos.save(cuaderno);
  await productos.save({ ...cuaderno, id: "p2", codigo: "BOR-01", nombre: "Borrador", stock: 3 });
});

describe("inventarioService.registrarEntrada", () => {
  it("adds the quantity to stock and records the entry with its reason", async () => {
    const result = await service.registrarEntrada("p1", { cantidad: "12", motivo: " Compra a Papelería Central " });

    expect(result).toEqual({
      ok: true,
      producto: { ...cuaderno, stock: 52 },
      movimiento: expect.objectContaining({
        id: "m1",
        tipo: "entrada",
        cantidad: 12,
        stockAnterior: 40,
        stockNuevo: 52,
        motivo: "Compra a Papelería Central",
        fecha: "2026-11-27T10:00:00.000Z",
      }),
    });
    expect(await stockOf("p1")).toBe(52);
    expect(await service.historial("p1")).toHaveLength(1);
  });

  it("rejects an invalid entry without touching stock or the history", async () => {
    expect(await service.registrarEntrada("p1", { cantidad: "0", motivo: "" })).toEqual({
      ok: false,
      errors: {
        cantidad: "La cantidad debe ser un número entero mayor que 0.",
        motivo: "Indique el motivo del movimiento.",
      },
    });
    expect(await stockOf("p1")).toBe(40);
    expect(await service.historial("p1")).toEqual([]);
  });

  it("reports a product that no longer exists", async () => {
    expect(await service.registrarEntrada("missing", { cantidad: "1", motivo: "Compra" })).toEqual({
      ok: false,
      errors: { general: "El producto ya no existe." },
    });
  });
});

describe("inventarioService.ajustarStock", () => {
  it("sets the counted stock and records the difference", async () => {
    const result = await service.ajustarStock("p1", { stock: "37", motivo: "Conteo físico" });

    expect(result.ok && result.movimiento).toMatchObject({
      tipo: "ajuste",
      cantidad: -3,
      stockAnterior: 40,
      stockNuevo: 37,
      motivo: "Conteo físico",
    });
    expect(await stockOf("p1")).toBe(37);
  });

  it("rejects a stock equal to the current one without recording anything", async () => {
    expect(await service.ajustarStock("p1", { stock: "40", motivo: "Conteo" })).toEqual({
      ok: false,
      errors: { stock: "El stock nuevo es igual al actual." },
    });
    expect(await service.historial("p1")).toEqual([]);
  });
});

describe("inventarioService.historial", () => {
  it("lists one product's movements, newest first", async () => {
    await service.registrarEntrada("p1", { cantidad: "5", motivo: "Compra" });
    clock = new Date("2026-11-27T11:00:00.000Z");
    await service.ajustarStock("p1", { stock: "44", motivo: "Conteo" });
    await service.registrarEntrada("p2", { cantidad: "1", motivo: "Compra" });

    expect((await service.historial("p1")).map((m) => [m.tipo, m.stockNuevo])).toEqual([
      ["ajuste", 44],
      ["entrada", 45],
    ]);
  });

  it("keeps movements of the same instant newest first", async () => {
    await service.registrarEntrada("p1", { cantidad: "1", motivo: "Primera" });
    await service.registrarEntrada("p1", { cantidad: "1", motivo: "Segunda" });

    expect((await service.historial("p1")).map((m) => m.motivo)).toEqual(["Segunda", "Primera"]);
  });

  it("reads movements saved before purchases existed without a purchase number", async () => {
    storage.setItem(
      "akinai.movimientos",
      JSON.stringify([{ id: "old", productoId: "p1", codigo: "CUA-A5", nombre: "Cuaderno A5", unidad: "und", fecha: "2026-11-20T10:00:00.000Z", tipo: "venta", cantidad: -1, stockAnterior: 41, stockNuevo: 40, motivo: "", ventaNumero: 1 }]),
    );

    expect((await service.historial("p1"))[0].compraNumero).toBeNull();
  });

  it("ignores corrupt stored data instead of crashing", async () => {
    storage.setItem("akinai.movimientos", "{not json");

    expect(await service.historial("p1")).toEqual([]);
  });
});

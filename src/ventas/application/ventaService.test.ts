import { beforeEach, describe, expect, it } from "vitest";
import { LocalStorageClienteRepository } from "../../clientes/infrastructure/localStorageClienteRepository.ts";
import type { Cliente } from "../../clientes/domain/cliente.ts";
import type { Producto } from "../../productos/domain/producto.ts";
import { LocalStorageProductoRepository } from "../../productos/infrastructure/localStorageProductoRepository.ts";
import { LocalStorageMovimientoRepository } from "../../inventario/infrastructure/localStorageMovimientoRepository.ts";
import { LocalStorageVentaRepository } from "../infrastructure/localStorageVentaRepository.ts";
import {
  createVentaService,
  resumenVentas,
  searchVentas,
  type VentaService,
} from "./ventaService.ts";

class MemoryStorage implements Pick<Storage, "getItem" | "setItem"> {
  readonly data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

const producto = (overrides: Partial<Producto>): Producto => ({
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
  ...overrides,
});

const roble: Cliente = {
  id: "c1",
  creadoEn: "2026-11-01T00:00:00.000Z",
  nombre: "Ferretería El Roble",
  tipoDocumento: "NIT",
  numeroDocumento: "900123456-7",
  email: "",
  telefono: "",
  ciudad: "",
  notas: "",
};

let storage: MemoryStorage;
let productos: LocalStorageProductoRepository;
let clientes: LocalStorageClienteRepository;
let service: VentaService;
let clock: Date;

const stockOf = async (id: string) => (await productos.findAll()).find((p) => p.id === id)?.stock;

beforeEach(async () => {
  storage = new MemoryStorage();
  productos = new LocalStorageProductoRepository(storage);
  clientes = new LocalStorageClienteRepository(storage);
  let nextId = 0;
  clock = new Date("2026-11-26T15:30:00.000Z");
  service = createVentaService(
    {
      ventas: new LocalStorageVentaRepository(storage),
      productos,
      clientes,
      movimientos: new LocalStorageMovimientoRepository(storage),
    },
    () => `v${++nextId}`,
    () => clock,
  );
  await productos.save(producto({ id: "p1" }));
  await productos.save(producto({ id: "p2", codigo: "BOR-01", nombre: "Borrador", precio: 1500, stock: 3 }));
  await clientes.save(roble);
});

describe("ventaService.registrar", () => {
  it("registers a sale with copied lines, total, client snapshot, number and date", async () => {
    const result = await service.registrar({
      clienteId: "c1",
      lineas: [
        { productoId: "p1", cantidad: 2 },
        { productoId: "p2", cantidad: 3 },
      ],
      notas: "  Entregar el lunes ",
    });

    expect(result).toEqual({
      ok: true,
      venta: {
        id: "v1",
        numero: 1,
        fecha: "2026-11-26T15:30:00.000Z",
        clienteId: "c1",
        clienteNombre: "Ferretería El Roble",
        lineas: [
          { productoId: "p1", codigo: "CUA-A5", nombre: "Cuaderno A5", unidad: "und", precioUnitario: 12500, cantidad: 2, descuento: 0, descuentoValor: 0, tarifaIva: 19, costoUnitario: null, subtotal: 25000 },
          { productoId: "p2", codigo: "BOR-01", nombre: "Borrador", unidad: "und", precioUnitario: 1500, cantidad: 3, descuento: 0, descuentoValor: 0, tarifaIva: 19, costoUnitario: null, subtotal: 4500 },
        ],
        subtotal: 29500,
        descuentoTotal: 0,
        impuestos: [{ tarifa: 19, base: 24790, iva: 4710 }],
        total: 29500,
        notas: "Entregar el lunes",
        estado: "registrada",
        anuladaEn: null,
      },
    });
    expect(await service.list()).toHaveLength(1);
  });

  it("applies line discounts to the totals and the IVA breakdown", async () => {
    const result = await service.registrar({
      clienteId: null,
      lineas: [
        { productoId: "p1", cantidad: 2, descuento: 10 },
        { productoId: "p2", cantidad: 1 },
      ],
      notas: "",
    });

    expect(result.ok && result.venta).toMatchObject({
      lineas: [
        { productoId: "p1", descuento: 10, descuentoValor: 2500, subtotal: 22500 },
        { productoId: "p2", descuento: 0, descuentoValor: 0, subtotal: 1500 },
      ],
      subtotal: 26500,
      descuentoTotal: 2500,
      impuestos: [{ tarifa: 19, base: 20168, iva: 3832 }],
      total: 24000,
    });
  });

  it("rejects an invalid discount without saving the sale or touching stock", async () => {
    const result = await service.registrar({
      clienteId: null,
      lineas: [{ productoId: "p1", cantidad: 1, descuento: 120 }],
      notas: "",
    });

    expect(result).toEqual({
      ok: false,
      errors: { descuentos: { p1: "El descuento debe ser un número entero entre 0 y 100." } },
    });
    expect(await service.list()).toEqual([]);
    expect(await stockOf("p1")).toBe(40);
  });

  it("reads sales saved before discounts and IVA as undiscounted, without a breakdown", async () => {
    storage.setItem(
      "akinai.ventas",
      JSON.stringify([
        {
          id: "old",
          numero: 1,
          fecha: "2026-11-20T10:00:00.000Z",
          clienteId: null,
          clienteNombre: "Consumidor final",
          lineas: [
            { productoId: "p1", codigo: "CUA-A5", nombre: "Cuaderno A5", unidad: "und", precioUnitario: 12500, cantidad: 2, subtotal: 25000 },
          ],
          total: 25000,
          notas: "",
          estado: "registrada",
          anuladaEn: null,
        },
      ]),
    );

    const [venta] = await service.list();
    expect(venta).toMatchObject({
      subtotal: 25000,
      descuentoTotal: 0,
      impuestos: null,
      total: 25000,
      lineas: [{ descuento: 0, descuentoValor: 0, tarifaIva: null, costoUnitario: null, subtotal: 25000 }],
    });
    expect((await service.anular("old")).ok).toBe(true);
    expect(await stockOf("p1")).toBe(42);
  });

  it("discounts the sold quantities from stock", async () => {
    await service.registrar({ clienteId: "c1", lineas: [{ productoId: "p1", cantidad: 5 }, { productoId: "p2", cantidad: 3 }], notas: "" });

    expect(await stockOf("p1")).toBe(35);
    expect(await stockOf("p2")).toBe(0);
  });

  it("sells to the final consumer when no client is chosen", async () => {
    const result = await service.registrar({ clienteId: null, lineas: [{ productoId: "p1", cantidad: 1 }], notas: "" });

    expect(result.ok && result.venta.clienteNombre).toBe("Consumidor final");
  });

  it("numbers sales consecutively", async () => {
    await service.registrar({ clienteId: null, lineas: [{ productoId: "p1", cantidad: 1 }], notas: "" });
    await service.registrar({ clienteId: null, lineas: [{ productoId: "p1", cantidad: 1 }], notas: "" });

    expect((await service.list()).map((v) => v.numero)).toEqual([2, 1]);
  });

  it("requires at least one product", async () => {
    expect(await service.registrar({ clienteId: null, lineas: [], notas: "" })).toEqual({
      ok: false,
      errors: { general: "Agregue al menos un producto." },
    });
  });

  it("rejects quantities above stock without saving the sale or touching any stock", async () => {
    const result = await service.registrar({
      clienteId: null,
      lineas: [
        { productoId: "p1", cantidad: 2 },
        { productoId: "p2", cantidad: 4 },
      ],
      notas: "",
    });

    expect(result).toEqual({ ok: false, errors: { lineas: { p2: "Solo hay 3 disponibles." } } });
    expect(await service.list()).toEqual([]);
    expect(await stockOf("p1")).toBe(40);
    expect(await stockOf("p2")).toBe(3);
  });

  it("rejects invalid quantities, repeated products and products that no longer exist", async () => {
    const result = await service.registrar({
      clienteId: null,
      lineas: [
        { productoId: "p1", cantidad: 0 },
        { productoId: "p2", cantidad: 1 },
        { productoId: "p2", cantidad: 1 },
        { productoId: "gone", cantidad: 1 },
      ],
      notas: "",
    });

    expect(result).toEqual({
      ok: false,
      errors: {
        lineas: {
          p1: "La cantidad debe ser un número entero mayor que 0.",
          p2: "El producto está repetido; ajuste la cantidad en una sola línea.",
          gone: "El producto ya no existe.",
        },
      },
    });
  });

  it("rejects a client that no longer exists", async () => {
    expect(
      await service.registrar({ clienteId: "gone", lineas: [{ productoId: "p1", cantidad: 1 }], notas: "" }),
    ).toEqual({ ok: false, errors: { cliente: "El cliente ya no existe." } });
  });

  it("limits notes to 500 characters", async () => {
    expect(
      await service.registrar({ clienteId: null, lineas: [{ productoId: "p1", cantidad: 1 }], notas: "a".repeat(501) }),
    ).toEqual({ ok: false, errors: { notas: "Las notas admiten como máximo 500 caracteres." } });
  });

  it("keeps the sale's copy of names and prices when the product changes later", async () => {
    await service.registrar({ clienteId: null, lineas: [{ productoId: "p1", cantidad: 1 }], notas: "" });
    const [p1] = await productos.findAll();
    await productos.save({ ...p1, nombre: "Cuaderno A5 nuevo", precio: 99999 });

    const [venta] = await service.list();
    expect(venta.lineas[0]).toMatchObject({ nombre: "Cuaderno A5", precioUnitario: 12500 });
    expect(venta.total).toBe(12500);
  });

  it("persists sales so a new service over the same storage sees them", async () => {
    await service.registrar({ clienteId: null, lineas: [{ productoId: "p1", cantidad: 1 }], notas: "" });

    const reopened = createVentaService({
      ventas: new LocalStorageVentaRepository(storage),
      productos: new LocalStorageProductoRepository(storage),
      clientes: new LocalStorageClienteRepository(storage),
      movimientos: new LocalStorageMovimientoRepository(storage),
    });
    expect((await reopened.list()).map((v) => v.numero)).toEqual([1]);
  });
});

describe("ventaService inventory movements", () => {
  const movimientos = async () => new LocalStorageMovimientoRepository(storage).findAll();

  it("records one sale movement per line, with the sale number", async () => {
    await service.registrar({ clienteId: null, lineas: [{ productoId: "p1", cantidad: 2 }, { productoId: "p2", cantidad: 3 }], notas: "" });

    expect((await movimientos()).map((m) => [m.productoId, m.tipo, m.cantidad, m.stockNuevo, m.ventaNumero])).toEqual([
      ["p1", "venta", -2, 38, 1],
      ["p2", "venta", -3, 0, 1],
    ]);
  });

  it("records no movement for a rejected sale", async () => {
    await service.registrar({ clienteId: null, lineas: [{ productoId: "p2", cantidad: 9 }], notas: "" });

    expect(await movimientos()).toEqual([]);
  });

  it("records the stock returned by a cancellation", async () => {
    const registered = await service.registrar({ clienteId: null, lineas: [{ productoId: "p1", cantidad: 2 }], notas: "" });
    if (!registered.ok) throw new Error("sale not registered");

    await service.anular(registered.venta.id);

    expect((await movimientos()).map((m) => [m.tipo, m.cantidad, m.stockNuevo, m.ventaNumero])).toEqual([
      ["venta", -2, 38, 1],
      ["anulacion", 2, 40, 1],
    ]);
  });
});

describe("ventaService.anular", () => {
  it("voids a sale, keeps it in the history and returns the stock", async () => {
    const registered = await service.registrar({ clienteId: "c1", lineas: [{ productoId: "p1", cantidad: 5 }], notas: "" });
    if (!registered.ok) throw new Error("setup failed");
    clock = new Date("2026-11-27T09:00:00.000Z");

    const result = await service.anular(registered.venta.id);

    expect(result.ok).toBe(true);
    const [venta] = await service.list();
    expect(venta).toMatchObject({ estado: "anulada", anuladaEn: "2026-11-27T09:00:00.000Z", total: 62500 });
    expect(await stockOf("p1")).toBe(40);
  });

  it("refuses to void a sale twice, so stock is returned only once", async () => {
    const registered = await service.registrar({ clienteId: null, lineas: [{ productoId: "p1", cantidad: 5 }], notas: "" });
    if (!registered.ok) throw new Error("setup failed");
    await service.anular(registered.venta.id);

    expect(await service.anular(registered.venta.id)).toEqual({
      ok: false,
      error: "La venta ya estaba anulada.",
    });
    expect(await stockOf("p1")).toBe(40);
  });

  it("still voids a sale whose product was deleted, returning stock only for existing products", async () => {
    const registered = await service.registrar({
      clienteId: null,
      lineas: [{ productoId: "p1", cantidad: 1 }, { productoId: "p2", cantidad: 1 }],
      notas: "",
    });
    if (!registered.ok) throw new Error("setup failed");
    await productos.remove("p2");

    expect((await service.anular(registered.venta.id)).ok).toBe(true);
    expect(await stockOf("p1")).toBe(40);
    expect((await productos.findAll()).map((p) => p.id)).toEqual(["p1"]);
  });

  it("reports a sale that does not exist", async () => {
    expect(await service.anular("missing")).toEqual({ ok: false, error: "La venta no existe." });
  });
});

describe("searchVentas and resumenVentas", () => {
  it("finds sales by number or client and sums only registered sales", async () => {
    await service.registrar({ clienteId: "c1", lineas: [{ productoId: "p1", cantidad: 2 }], notas: "" });
    const second = await service.registrar({ clienteId: null, lineas: [{ productoId: "p2", cantidad: 1 }], notas: "" });
    await service.registrar({ clienteId: null, lineas: [{ productoId: "p1", cantidad: 1 }], notas: "" });
    if (!second.ok) throw new Error("setup failed");
    await service.anular(second.venta.id);
    const ventas = await service.list();

    expect(searchVentas(ventas, "roble").map((v) => v.numero)).toEqual([1]);
    expect(searchVentas(ventas, "#3").map((v) => v.numero)).toEqual([3]);
    expect(searchVentas(ventas, "2").map((v) => v.numero)).toEqual([2]);
    expect(searchVentas(ventas, "consumidor").map((v) => v.numero)).toEqual([3, 2]);
    expect(searchVentas(ventas, " ")).toHaveLength(3);
    expect(resumenVentas(ventas)).toEqual({ registradas: 2, anuladas: 1, totalVendido: 37500 });
  });
});

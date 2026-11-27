import { beforeEach, describe, expect, it } from "vitest";
import { LocalStorageMovimientoRepository } from "../../inventario/infrastructure/localStorageMovimientoRepository.ts";
import type { Producto } from "../../productos/domain/producto.ts";
import { LocalStorageProductoRepository } from "../../productos/infrastructure/localStorageProductoRepository.ts";
import type { Proveedor } from "../../proveedores/domain/proveedor.ts";
import { LocalStorageProveedorRepository } from "../../proveedores/infrastructure/localStorageProveedorRepository.ts";
import { LocalStorageCompraRepository } from "../infrastructure/localStorageCompraRepository.ts";
import { createCompraService, type CompraService } from "./compraService.ts";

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
  precio: 11900,
  stock: 10,
  stockMinimo: 5,
  descripcion: "",
  tarifaIva: 19,
  costo: 1000,
  ...overrides,
});

const central: Proveedor = {
  id: "s1",
  creadoEn: "2026-11-01T00:00:00.000Z",
  nombre: "Papelería Central S.A.S.",
  tipoDocumento: "NIT",
  numeroDocumento: "900555123-4",
  contacto: "",
  email: "",
  telefono: "",
  ciudad: "",
  notas: "",
};

let storage: MemoryStorage;
let productos: LocalStorageProductoRepository;
let movimientos: LocalStorageMovimientoRepository;
let service: CompraService;

const productoActual = async (id: string) => (await productos.findAll()).find((p) => p.id === id)!;
const snapshot = () => JSON.stringify([...storage.data.entries()].sort());

beforeEach(async () => {
  storage = new MemoryStorage();
  productos = new LocalStorageProductoRepository(storage);
  movimientos = new LocalStorageMovimientoRepository(storage);
  const proveedores = new LocalStorageProveedorRepository(storage);
  let nextId = 0;
  service = createCompraService(
    { compras: new LocalStorageCompraRepository(storage), productos, proveedores, movimientos },
    () => `id${++nextId}`,
    () => new Date("2026-11-27T10:00:00.000Z"),
  );
  await productos.save(producto({ id: "p1" }));
  await productos.save(producto({ id: "p2", codigo: "BOR-01", nombre: "Borrador", stock: 0, costo: 0 }));
  await proveedores.save(central);
});

describe("compraService.registrar", () => {
  it("registers the purchase, adds stock and averages the cost", async () => {
    const result = await service.registrar({
      proveedorId: "s1",
      facturaProveedor: " fe-1234 ",
      lineas: [
        { productoId: "p1", cantidad: 10, costoUnitario: 1400 },
        { productoId: "p2", cantidad: 5, costoUnitario: 600 },
      ],
      notas: "",
    });

    expect(result).toMatchObject({
      ok: true,
      compra: {
        numero: 1,
        fecha: "2026-11-27T10:00:00.000Z",
        proveedorId: "s1",
        proveedorNombre: "Papelería Central S.A.S.",
        facturaProveedor: "FE-1234",
        total: 17000,
        estado: "registrada",
        anuladaEn: null,
      },
    });
    expect(await productoActual("p1")).toMatchObject({ stock: 20, costo: 1200 });
    expect(await productoActual("p2")).toMatchObject({ stock: 5, costo: 600 });
  });

  it("records a purchase movement per line, naming the supplier", async () => {
    await service.registrar({ proveedorId: "s1", facturaProveedor: "", lineas: [{ productoId: "p1", cantidad: 10, costoUnitario: 1400 }], notas: "" });

    expect((await movimientos.findAll()).map((m) => [m.tipo, m.cantidad, m.stockNuevo, m.compraNumero, m.motivo])).toEqual([
      ["compra", 10, 20, 1, "Papelería Central S.A.S."],
    ]);
  });

  it("numbers purchases consecutively, newest first", async () => {
    const line = [{ productoId: "p1", cantidad: 1, costoUnitario: 1000 }];
    await service.registrar({ proveedorId: "s1", facturaProveedor: "", lineas: line, notas: "" });
    await service.registrar({ proveedorId: "s1", facturaProveedor: "", lineas: line, notas: "" });

    expect((await service.list()).map((c) => c.numero)).toEqual([2, 1]);
  });

  it("rejects an invalid purchase without writing anything", async () => {
    const before = snapshot();

    expect(
      await service.registrar({
        proveedorId: "",
        facturaProveedor: "",
        lineas: [
          { productoId: "p1", cantidad: 0, costoUnitario: 1000 },
          { productoId: "p2", cantidad: 1, costoUnitario: 0 },
        ],
        notas: "",
      }),
    ).toEqual({
      ok: false,
      errors: {
        proveedor: "Elija el proveedor.",
        cantidades: { p1: "La cantidad debe ser un número entero mayor que 0." },
        costos: { p2: "El costo debe ser un valor en pesos mayor que 0, sin decimales." },
      },
    });
    expect(snapshot()).toBe(before);
  });

  it("requires at least one product", async () => {
    expect(await service.registrar({ proveedorId: "s1", facturaProveedor: "", lineas: [], notas: "" })).toEqual({
      ok: false,
      errors: { general: "Agregue al menos un producto." },
    });
  });

  it("reports a supplier or product that no longer exists", async () => {
    expect(
      await service.registrar({ proveedorId: "gone", facturaProveedor: "", lineas: [{ productoId: "gone", cantidad: 1, costoUnitario: 10 }], notas: "" }),
    ).toEqual({
      ok: false,
      errors: { proveedor: "El proveedor ya no existe.", cantidades: { gone: "El producto ya no existe." } },
    });
  });

  it("validates the supplier invoice number", async () => {
    const result = await service.registrar({ proveedorId: "s1", facturaProveedor: "FE#12", lineas: [{ productoId: "p1", cantidad: 1, costoUnitario: 10 }], notas: "" });

    expect(result).toEqual({ ok: false, errors: { facturaProveedor: "Use solo letras, números y guiones." } });
  });
});

describe("compraService.anular", () => {
  it("takes the stock back out, reverts the cost and records the movement", async () => {
    const registered = await service.registrar({ proveedorId: "s1", facturaProveedor: "", lineas: [{ productoId: "p1", cantidad: 10, costoUnitario: 1400 }], notas: "" });
    if (!registered.ok) throw new Error("not registered");

    const result = await service.anular(registered.compra.id);

    expect(result.ok && result.compra).toMatchObject({ estado: "anulada", anuladaEn: "2026-11-27T10:00:00.000Z" });
    expect(await productoActual("p1")).toMatchObject({ stock: 10, costo: 1000 });
    expect((await movimientos.findAll()).at(-1)).toMatchObject({ tipo: "anulacion-compra", cantidad: -10, compraNumero: 1 });
  });

  it("restores an unknown cost (0) when the purchase is cancelled", async () => {
    await productos.save(producto({ id: "p3", codigo: "LEG-1", nombre: "Heredado", stock: 20, costo: 0 }));
    const registered = await service.registrar({ proveedorId: "s1", facturaProveedor: "", lineas: [{ productoId: "p3", cantidad: 10, costoUnitario: 1400 }], notas: "" });
    if (!registered.ok) throw new Error("not registered");
    expect((await productoActual("p3")).costo).toBe(1400);

    await service.anular(registered.compra.id);

    expect(await productoActual("p3")).toMatchObject({ stock: 20, costo: 0 });
  });

  it("restores the previous cost even after sales in between", async () => {
    // Stock 10 at $1.000; buy 10 at $3.000 → $2.000; sell 5; cancel the purchase.
    const registered = await service.registrar({ proveedorId: "s1", facturaProveedor: "", lineas: [{ productoId: "p1", cantidad: 10, costoUnitario: 3000 }], notas: "" });
    if (!registered.ok) throw new Error("not registered");
    await productos.save({ ...(await productoActual("p1")), stock: 15 });

    await service.anular(registered.compra.id);

    expect(await productoActual("p1")).toMatchObject({ stock: 5, costo: 1000 });
  });

  it("keeps the current cost when a later purchase already changed it", async () => {
    const line = (costoUnitario: number) => [{ productoId: "p1", cantidad: 10, costoUnitario }];
    const first = await service.registrar({ proveedorId: "s1", facturaProveedor: "", lineas: line(3000), notas: "" });
    if (!first.ok) throw new Error("not registered");
    await service.registrar({ proveedorId: "s1", facturaProveedor: "", lineas: line(1000), notas: "" });
    const costoActual = (await productoActual("p1")).costo;

    await service.anular(first.compra.id);

    expect(await productoActual("p1")).toMatchObject({ stock: 20, costo: costoActual });
  });

  it("stores on each line the cost before and after the purchase", async () => {
    const result = await service.registrar({ proveedorId: "s1", facturaProveedor: "", lineas: [{ productoId: "p1", cantidad: 10, costoUnitario: 1400 }], notas: "" });

    expect(result.ok && result.compra.lineas[0]).toMatchObject({ costoAnterior: 1000, costoResultante: 1200 });
  });

  it("refuses when part of that stock was already sold, without writing anything", async () => {
    const registered = await service.registrar({ proveedorId: "s1", facturaProveedor: "", lineas: [{ productoId: "p2", cantidad: 5, costoUnitario: 600 }], notas: "" });
    if (!registered.ok) throw new Error("not registered");
    await productos.save({ ...(await productoActual("p2")), stock: 3 });
    const before = snapshot();

    expect(await service.anular(registered.compra.id)).toEqual({
      ok: false,
      error: "No se puede anular: Borrador tiene 3 und y la compra sumó 5.",
    });
    expect(snapshot()).toBe(before);
  });

  it("rejects cancelling twice or a missing purchase", async () => {
    const registered = await service.registrar({ proveedorId: "s1", facturaProveedor: "", lineas: [{ productoId: "p1", cantidad: 1, costoUnitario: 1000 }], notas: "" });
    if (!registered.ok) throw new Error("not registered");
    await service.anular(registered.compra.id);

    expect(await service.anular(registered.compra.id)).toEqual({ ok: false, error: "La compra ya estaba anulada." });
    expect(await service.anular("missing")).toEqual({ ok: false, error: "La compra no existe." });
  });
});

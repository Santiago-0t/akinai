import { beforeAll, describe, expect, it } from "vitest";
import { contarDatos, importarDatos } from "../../src/app/importar.ts";
import { createServicios, repositoriosLocales } from "../../src/app/servicios.ts";
import { repositoriosSupabase } from "../../src/app/repositoriosSupabase.ts";
import { localStack, nuevoUsuario } from "./local.ts";

type Usuario = Awaited<ReturnType<typeof nuevoUsuario>>;

let a: Usuario;
let b: Usuario;

beforeAll(async () => {
  const stack = localStack();
  [a, b] = await Promise.all([nuevoUsuario(stack, "repo-a"), nuevoUsuario(stack, "repo-b")]);
});

const productoInput = (overrides: Record<string, unknown> = {}) => ({
  codigo: "CUA-A5", nombre: "Cuaderno A5", categoria: "Papelería", unidad: "und" as const, precio: "11.900",
  stock: "10", stockMinimo: "3", descripcion: "", tarifaIva: 19 as const, ...overrides,
});

describe("Supabase repositories behind the app's services", () => {
  it("stores and reads back every field of a record exactly", async () => {
    const repos = repositoriosSupabase(a.client);
    const producto = {
      id: crypto.randomUUID(), creadoEn: "2026-11-01T10:00:00.000Z", codigo: "FID-1", nombre: "Fidelidad",
      categoria: "", unidad: "caja" as const, precio: 1250000, stock: 7, stockMinimo: 2, descripcion: "Con ñ y tildes",
      tarifaIva: 5 as const, costo: 900000,
    };
    await repos.productos.save(producto);
    expect((await repos.productos.findAll()).find((p) => p.id === producto.id)).toEqual(producto);

    const venta = {
      id: crypto.randomUUID(), numero: 900001, fecha: "2026-11-27T15:30:00.123Z", clienteId: null,
      clienteNombre: "Consumidor final",
      lineas: [{ productoId: producto.id, codigo: "FID-1", nombre: "Fidelidad", unidad: "caja" as const, precioUnitario: 1250000,
        cantidad: 1, descuento: 10, descuentoValor: 125000, tarifaIva: 5 as const, costoUnitario: 900000, subtotal: 1125000 }],
      subtotal: 1250000, descuentoTotal: 125000, impuestos: [{ tarifa: 5 as const, base: 1071429, iva: 53571 }],
      total: 1125000, notas: "", estado: "registrada" as const, anuladaEn: null,
    };
    await repos.ventas.save(venta);
    expect((await repos.ventas.findAll()).find((v) => v.id === venta.id)).toEqual(venta);
  });

  it("runs a full sale through the services: stock, movements and history", async () => {
    const servicios = createServicios(repositoriosSupabase(a.client));
    const creado = await servicios.productos.create(productoInput({ codigo: `S-${crypto.randomUUID().slice(0, 8)}` }));
    if (!creado.ok) throw new Error(JSON.stringify(creado.errors));
    const venta = await servicios.ventas.registrar({ clienteId: null, lineas: [{ productoId: creado.producto.id, cantidad: 3, descuento: 10 }], notas: "" });
    if (!venta.ok) throw new Error(JSON.stringify(venta.errors));

    expect((await servicios.productos.list()).find((p) => p.id === creado.producto.id)?.stock).toBe(7);
    expect((await servicios.inventario.historial(creado.producto.id)).map((m) => [m.tipo, m.stockNuevo])).toEqual([
      ["venta", 7],
      ["inicial", 10],
    ]);
    const anulada = await servicios.ventas.anular(venta.venta.id);
    expect(anulada.ok && anulada.venta.estado).toBe("anulada");
    expect((await servicios.productos.list()).find((p) => p.id === creado.producto.id)?.stock).toBe(10);
  });

  it("purchases average the cost and cancelling restores it", async () => {
    const servicios = createServicios(repositoriosSupabase(a.client));
    const proveedor = await servicios.proveedores.create({
      nombre: "Central", tipoDocumento: "NIT", numeroDocumento: `9-${String(Date.now()).slice(-8)}`, contacto: "",
      email: "", telefono: "", ciudad: "", notas: "",
    });
    const creado = await servicios.productos.create(productoInput({ codigo: `K-${crypto.randomUUID().slice(0, 8)}` }));
    if (!proveedor.ok || !creado.ok) throw new Error("setup failed");
    const compra = await servicios.compras.registrar({
      proveedorId: proveedor.proveedor.id, facturaProveedor: "FE-1",
      lineas: [{ productoId: creado.producto.id, cantidad: 10, costoUnitario: 1400 }], notas: "",
    });
    if (!compra.ok) throw new Error(JSON.stringify(compra.errors));
    expect((await servicios.productos.list()).find((p) => p.id === creado.producto.id)).toMatchObject({ stock: 20, costo: 1400 });
    await servicios.compras.anular(compra.compra.id);
    expect((await servicios.productos.list()).find((p) => p.id === creado.producto.id)).toMatchObject({ stock: 10, costo: 0 });
  });

  it("updates and removes catalogue records", async () => {
    const servicios = createServicios(repositoriosSupabase(a.client));
    const creado = await servicios.clientes.create({
      nombre: "Café Altamira", tipoDocumento: "CC", numeroDocumento: `${Date.now()}`.slice(-10), email: "", telefono: "", ciudad: "", notas: "",
    });
    if (!creado.ok) throw new Error("not created");
    const actualizado = await servicios.clientes.update(creado.cliente.id, { ...creado.cliente, ciudad: "Medellín" });
    expect(actualizado.ok && actualizado.cliente.ciudad).toBe("Medellín");
    await servicios.clientes.remove(creado.cliente.id);
    expect((await servicios.clientes.list()).some((c) => c.id === creado.cliente.id)).toBe(false);
  });

  it("each account sees only its own data", async () => {
    const deA = createServicios(repositoriosSupabase(a.client));
    const deB = createServicios(repositoriosSupabase(b.client));
    await deA.productos.create(productoInput({ codigo: `PRIV-${crypto.randomUUID().slice(0, 6)}` }));
    expect((await deA.productos.list()).length).toBeGreaterThan(0);
    expect(await deB.productos.list()).toEqual([]);
  });

  it("imports the demo data into an empty account, and a retry duplicates nothing", async () => {
    const memoria = new Map<string, string>();
    const demo = repositoriosLocales({ getItem: (k) => memoria.get(k) ?? null, setItem: (k, v) => void memoria.set(k, v) });
    const enDemo = createServicios(demo);
    const creado = await enDemo.productos.create(productoInput({ codigo: "DEMO-1" }));
    if (!creado.ok) throw new Error("setup");
    for (let i = 0; i < 3; i++) {
      await enDemo.ventas.registrar({ clienteId: null, lineas: [{ productoId: creado.producto.id, cantidad: 1 }], notas: "" });
    }
    const stack = localStack();
    const c = await nuevoUsuario(stack, "importa");
    const cuenta = repositoriosSupabase(c.client);

    await importarDatos(demo, cuenta);
    await importarDatos(demo, cuenta); // as if the first run had been cut short

    expect(await contarDatos(cuenta)).toEqual(await contarDatos(demo));
    const servicios = createServicios(cuenta);
    expect((await servicios.productos.list())[0]).toMatchObject({ codigo: "DEMO-1", stock: 7 });
    expect((await servicios.inventario.historial(creado.producto.id)).length).toBe(4);
  });

  it("reads more than the API's 1000-row page", async () => {
    const repos = repositoriosSupabase(b.client);
    const filas = Array.from({ length: 1205 }, (_, i) => ({
      id: `mov-${i}`, producto_id: "p1", codigo: "C", nombre: "C", unidad: "und",
      fecha: new Date(Date.UTC(2026, 0, 1, 0, 0, i)).toISOString(), tipo: "entrada", cantidad: 1,
      stock_anterior: i, stock_nuevo: i + 1, motivo: "Carga",
    }));
    const { error } = await b.client.from("movimientos").insert(filas);
    expect(error).toBeNull();
    expect((await repos.movimientos.findAll()).length).toBe(1205);
  });
});

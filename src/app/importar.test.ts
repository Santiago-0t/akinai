import { describe, expect, it } from "vitest";
import { borrarDatosDemo, contarDatos, importarDatos } from "./importar.ts";
import { createServicios, repositoriosLocales } from "./servicios.ts";

class MemoryStorage implements Pick<Storage, "getItem" | "setItem" | "removeItem"> {
  readonly data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
}

async function demoConDatos() {
  const repos = repositoriosLocales(new MemoryStorage());
  const servicios = createServicios(repos);
  const producto = await servicios.productos.create({
    codigo: "CUA-A5", nombre: "Cuaderno A5", categoria: "", unidad: "und", precio: "11900",
    stock: "10", stockMinimo: "", descripcion: "", tarifaIva: 19,
  });
  if (!producto.ok) throw new Error("setup");
  await servicios.clientes.create({ nombre: "Café Altamira", tipoDocumento: "CC", numeroDocumento: "1020", email: "", telefono: "", ciudad: "", notas: "" });
  await servicios.ventas.registrar({ clienteId: null, lineas: [{ productoId: producto.producto.id, cantidad: 2 }], notas: "" });
  return repos;
}

describe("contarDatos", () => {
  it("counts the records of every collection", async () => {
    expect(await contarDatos(await demoConDatos())).toEqual({
      clientes: 1, proveedores: 0, productos: 1, ventas: 1, compras: 0, movimientos: 2, total: 5,
    });
    expect((await contarDatos(repositoriosLocales(new MemoryStorage()))).total).toBe(0);
  });
});

describe("importarDatos", () => {
  it("copies every collection, keeping ids, so the data works the same at the destination", async () => {
    const origen = await demoConDatos();
    const destino = repositoriosLocales(new MemoryStorage());

    const resultado = await importarDatos(origen, destino);

    expect(resultado).toEqual(await contarDatos(origen));
    expect(await destino.productos.findAll()).toEqual(await origen.productos.findAll());
    expect(await destino.ventas.findAll()).toEqual(await origen.ventas.findAll());
    expect(await destino.movimientos.findAll()).toEqual(await origen.movimientos.findAll());
  });

  it("can be run again without duplicating anything", async () => {
    const origen = await demoConDatos();
    const destino = repositoriosLocales(new MemoryStorage());
    await importarDatos(origen, destino);
    await importarDatos(origen, destino);
    expect(await contarDatos(destino)).toEqual(await contarDatos(origen));
  });

  it("leaves the origin untouched", async () => {
    const origen = await demoConDatos();
    const antes = await contarDatos(origen);
    await importarDatos(origen, repositoriosLocales(new MemoryStorage()));
    expect(await contarDatos(origen)).toEqual(antes);
  });
});

describe("borrarDatosDemo", () => {
  it("empties every demo collection of the browser and nothing else", async () => {
    const storage = new MemoryStorage();
    storage.setItem("akinai.theme", "dark");
    const repos = repositoriosLocales(storage);
    const servicios = createServicios(repos);
    await servicios.clientes.create({ nombre: "Café", tipoDocumento: "CC", numeroDocumento: "1020", email: "", telefono: "", ciudad: "", notas: "" });
    await servicios.productos.create({
      codigo: "A", nombre: "A", categoria: "", unidad: "und", precio: "100", stock: "1", stockMinimo: "", descripcion: "", tarifaIva: 19,
    });

    borrarDatosDemo(storage);

    expect((await contarDatos(repositoriosLocales(storage))).total).toBe(0);
    expect(storage.getItem("akinai.theme")).toBe("dark");
  });
});

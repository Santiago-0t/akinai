import { describe, expect, it } from "vitest";
import { createServicios, repositoriosLocales } from "./servicios.ts";

class MemoryStorage implements Pick<Storage, "getItem" | "setItem"> {
  readonly data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

describe("createServicios", () => {
  it("wires every service to the same repositories", async () => {
    const storage = new MemoryStorage();
    const servicios = createServicios(repositoriosLocales(storage));

    const creado = await servicios.productos.create({
      codigo: "CUA-A5", nombre: "Cuaderno A5", categoria: "", unidad: "und", precio: "11900",
      stock: "10", stockMinimo: "", descripcion: "", tarifaIva: 19,
    });
    if (!creado.ok) throw new Error("product not created");
    const venta = await servicios.ventas.registrar({
      clienteId: null, lineas: [{ productoId: creado.producto.id, cantidad: 3 }], notas: "",
    });

    expect(venta.ok).toBe(true);
    expect((await servicios.productos.list())[0].stock).toBe(7);
    expect((await servicios.inventario.historial(creado.producto.id)).map((m) => m.tipo)).toEqual(["venta", "inicial"]);
  });
});

import { beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { anonimo, localStack, nuevoUsuario } from "./local.ts";

type Usuario = Awaited<ReturnType<typeof nuevoUsuario>>;

/** One valid row per table, without user_id: the database fills it in. */
const FILAS: Record<string, (id: string) => Record<string, unknown>> = {
  clientes: (id) => ({ id, nombre: "Ferretería El Roble", tipo_documento: "NIT", numero_documento: `900-${id.slice(0, 8)}` }),
  proveedores: (id) => ({ id, nombre: "Papelería Central", tipo_documento: "NIT", numero_documento: `800-${id.slice(0, 8)}` }),
  productos: (id) => ({ id, codigo: `C-${id.slice(0, 8)}`, nombre: "Cuaderno A5", unidad: "und", precio: 11900, tarifa_iva: 19 }),
  ventas: (id) => ({ id, numero: Math.floor(Math.random() * 1e9), fecha: new Date().toISOString(), cliente_nombre: "Consumidor final", lineas: [], total: 0 }),
  compras: (id) => ({ id, numero: Math.floor(Math.random() * 1e9), fecha: new Date().toISOString(), proveedor_id: "s1", proveedor_nombre: "Central", lineas: [], total: 0 }),
  movimientos: (id) => ({ id, producto_id: "p1", codigo: "C", nombre: "Cuaderno", unidad: "und", fecha: new Date().toISOString(), tipo: "entrada", cantidad: 1, stock_anterior: 0, stock_nuevo: 1, motivo: "Compra" }),
};
const TABLAS = Object.keys(FILAS);

let a: Usuario;
let b: Usuario;
let anon: SupabaseClient;

beforeAll(async () => {
  const stack = localStack();
  [a, b] = await Promise.all([nuevoUsuario(stack, "a"), nuevoUsuario(stack, "b")]);
  anon = anonimo(stack);
});

const insertar = async (client: SupabaseClient, tabla: string, fila: Record<string, unknown>) =>
  client.from(tabla).insert(fila).select().single();

describe.each(TABLAS)("RLS on %s", (tabla) => {
  it("the owner inserts and reads its rows; user_id is filled in by the database", async () => {
    const id = crypto.randomUUID();
    const { data, error } = await insertar(a.client, tabla, FILAS[tabla](id));
    expect(error).toBeNull();
    expect(data).toMatchObject({ id, user_id: a.id });
    const leidas = await a.client.from(tabla).select("id").eq("id", id);
    expect(leidas.data).toEqual([{ id }]);
  });

  it("another user cannot read, change or delete them", async () => {
    const id = crypto.randomUUID();
    await insertar(a.client, tabla, FILAS[tabla](id));

    const leidas = await b.client.from(tabla).select("*").eq("id", id);
    expect(leidas.data).toEqual([]);

    const cambio = await b.client.from(tabla).update({ creado_en: new Date(0).toISOString() }).eq("id", id).select();
    expect(cambio.data ?? []).toEqual([]);
    const borrado = await b.client.from(tabla).delete().eq("id", id).select();
    expect(borrado.data ?? []).toEqual([]);

    const sigue = await a.client.from(tabla).select("id, creado_en").eq("id", id).single();
    expect(sigue.data?.id).toBe(id);
    expect(sigue.data?.creado_en).not.toBe(new Date(0).toISOString());
  });

  it("nobody can write a row on someone else's behalf", async () => {
    const { error } = await insertar(b.client, tabla, { ...FILAS[tabla](crypto.randomUUID()), user_id: a.id });
    expect(error?.code).toBe("42501");
  });

  it("without signing in there is nothing to read and nothing can be written", async () => {
    const leidas = await anon.from(tabla).select("*");
    expect(leidas.data ?? []).toEqual([]);
    const { error } = await insertar(anon, tabla, FILAS[tabla](crypto.randomUUID()));
    expect(error).not.toBeNull();
  });
});

describe("data rules", () => {
  it("each user has its own namespace: same ids, codes and numbers do not clash", async () => {
    const fila = { ...FILAS.productos("p1"), codigo: "CUA-A5" };
    expect((await insertar(a.client, "productos", fila)).error).toBeNull();
    expect((await insertar(b.client, "productos", fila)).error).toBeNull();
  });

  it("one user cannot repeat a product code", async () => {
    await insertar(a.client, "productos", { ...FILAS.productos(crypto.randomUUID()), codigo: "UNICO-1" });
    const { error } = await insertar(a.client, "productos", { ...FILAS.productos(crypto.randomUUID()), codigo: "UNICO-1" });
    expect(error?.code).toBe("23505");
  });

  it("rejects an IVA rate outside 0, 5 and 19", async () => {
    const { error } = await insertar(a.client, "productos", { ...FILAS.productos(crypto.randomUUID()), tarifa_iva: 16 });
    expect(error?.code).toBe("23514");
  });

  it("movements are append-only, also for their owner", async () => {
    const id = crypto.randomUUID();
    await insertar(a.client, "movimientos", FILAS.movimientos(id));
    const cambio = await a.client.from("movimientos").update({ cantidad: 999 }).eq("id", id).select();
    expect(cambio.data ?? []).toEqual([]);
    const borrado = await a.client.from("movimientos").delete().eq("id", id).select();
    expect(borrado.data ?? []).toEqual([]);
    const sigue = await a.client.from("movimientos").select("cantidad").eq("id", id).single();
    expect(sigue.data?.cantidad).toBe(1);
  });

  describe.each(["ventas", "compras"])("%s can only be cancelled", (tabla) => {
    const registrar = async () => {
      const id = crypto.randomUUID();
      const { data } = await insertar(a.client, tabla, FILAS[tabla](id));
      return data as Record<string, unknown>;
    };

    it("rejects rewriting a registered one (totals, lines, date)", async () => {
      const fila = await registrar();
      for (const cambio of [{ total: 999999 }, { lineas: [{ falsa: true }] }, { fecha: new Date(0).toISOString() }]) {
        const { error } = await a.client.from(tabla).update(cambio).eq("id", fila.id);
        expect(error?.message).toContain("solo puede anularse");
      }
      const sigue = await a.client.from(tabla).select("total").eq("id", fila.id).single();
      expect(sigue.data?.total).toBe(fila.total);
    });

    it("allows cancelling, and nothing after that", async () => {
      const fila = await registrar();
      const anulada = await a.client.from(tabla).update({ estado: "anulada", anulada_en: new Date().toISOString() }).eq("id", fila.id).select().single();
      expect(anulada.error).toBeNull();
      expect(anulada.data?.estado).toBe("anulada");
      const reabrir = await a.client.from(tabla).update({ estado: "registrada", anulada_en: null }).eq("id", fila.id);
      expect(reabrir.error?.message).toContain("solo puede anularse");
    });

    it("accepts writing the same values again (the app saves whole records)", async () => {
      const fila = await registrar();
      const { user_id: _u, creado_en: _c, ...mismos } = fila;
      const { error } = await a.client.from(tabla).upsert(mismos, { onConflict: "user_id,id" });
      expect(error).toBeNull();
    });
  });

  it("sales and purchases are never deleted, only cancelled", async () => {
    for (const tabla of ["ventas", "compras"]) {
      const id = crypto.randomUUID();
      await insertar(a.client, tabla, FILAS[tabla](id));
      await a.client.from(tabla).delete().eq("id", id);
      const sigue = await a.client.from(tabla).select("id").eq("id", id);
      expect(sigue.data).toEqual([{ id }]);
    }
  });
});

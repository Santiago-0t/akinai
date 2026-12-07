import type { SupabaseClient } from "@supabase/supabase-js";
import type { Cliente } from "../clientes/domain/cliente.ts";
import type { Compra } from "../compras/domain/compra.ts";
import type { Movimiento } from "../inventario/domain/movimiento.ts";
import type { Producto } from "../productos/domain/producto.ts";
import type { Proveedor } from "../proveedores/domain/proveedor.ts";
import { SupabaseRepository } from "../shared/supabaseRepository.ts";
import type { Venta } from "../ventas/domain/venta.ts";
import type { Repositorios } from "./servicios.ts";

/** Account mode: each collection in its Supabase table, scoped to the signed-in user by RLS. */
export function repositoriosSupabase(client: SupabaseClient): Repositorios {
  // Sales, purchases and movements have no creadoEn in the domain: the column is only bookkeeping.
  const sinCreado = { omitir: ["creado_en"] };
  return {
    clientes: new SupabaseRepository<Cliente>(client, "clientes"),
    proveedores: new SupabaseRepository<Proveedor>(client, "proveedores"),
    productos: new SupabaseRepository<Producto>(client, "productos"),
    ventas: new SupabaseRepository<Venta>(client, "ventas", sinCreado),
    compras: new SupabaseRepository<Compra>(client, "compras", sinCreado),
    movimientos: new SupabaseRepository<Movimiento>(client, "movimientos", { ...sinCreado, soloAlta: true }),
  };
}

import type { Repositorios } from "./servicios.ts";

const COLECCIONES = ["clientes", "proveedores", "productos", "compras", "ventas", "movimientos"] as const;

export type Conteo = Record<(typeof COLECCIONES)[number], number> & { total: number };

type Guardable = { findAll(): Promise<{ id: string }[]>; save(registro: { id: string }): Promise<void> };
/** A repository that can store many records in one go (Supabase does it in batches). */
type ConLote = { saveAll(registros: { id: string }[]): Promise<void> };

const conLote = (repo: object): repo is ConLote => typeof (repo as Partial<ConLote>).saveAll === "function";

/** How many records each collection holds, and in all. */
export async function contarDatos(repos: Repositorios): Promise<Conteo> {
  const cuentas = await Promise.all(COLECCIONES.map(async (c) => [c, (await repos[c].findAll()).length] as const));
  const conteo = Object.fromEntries(cuentas) as Record<(typeof COLECCIONES)[number], number>;
  return { ...conteo, total: cuentas.reduce((sum, [, n]) => sum + n, 0) };
}

/**
 * Copies every record from one storage to another, keeping ids, so sales still point at
 * their products and movements at theirs. The origin is left untouched, and running it
 * again changes nothing: records are written by id (movements: only if missing).
 */
export async function importarDatos(origen: Repositorios, destino: Repositorios): Promise<Conteo> {
  for (const coleccion of COLECCIONES) {
    const registros = await (origen[coleccion] as Guardable).findAll();
    const repo = destino[coleccion] as Guardable;
    if (conLote(repo)) {
      await repo.saveAll(registros);
    } else {
      for (const registro of registros) {
        await repo.save(registro);
      }
    }
  }
  return contarDatos(origen);
}

/** localStorage keys of the demo collections (see each module's LocalStorage repository). */
const CLAVES_DEMO = [
  "akinai.clientes",
  "akinai.proveedores",
  "akinai.productos",
  "akinai.compras",
  "akinai.ventas",
  "akinai.movimientos",
] as const;

/**
 * Empties the demo data of this browser, after it was brought into an account, so the
 * next person using the browser does not find it. Settings such as the theme stay.
 */
export function borrarDatosDemo(storage: Pick<Storage, "removeItem"> = localStorage): void {
  for (const clave of CLAVES_DEMO) {
    storage.removeItem(clave);
  }
}

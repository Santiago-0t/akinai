import type { SupabaseClient } from "@supabase/supabase-js";

/** PostgREST returns at most this many rows per request (Supabase's default max-rows). */
const PAGINA = 1000;
/** Records sent per request when saving many at once. */
const LOTE = 500;

const aSnake = (key: string) => key.replace(/[A-Z]/g, (letra) => `_${letra.toLowerCase()}`);
const aCamel = (key: string) => key.replace(/_([a-z])/g, (_, letra: string) => letra.toUpperCase());

/** Columns holding timestamps: Postgres returns "…22.123456+00:00", the app uses "…22.123Z". */
const FECHAS = new Set(["creado_en", "fecha", "anulada_en"]);

type Opciones = {
  /** Database columns the domain record does not have (besides user_id), e.g. creado_en on sales. */
  omitir?: readonly string[];
  /**
   * Append-only collection (movements): records are inserted, never updated. An upsert
   * would need UPDATE permission, which the database withholds on purpose.
   */
  soloAlta?: boolean;
};

/**
 * A collection stored in one Supabase table. Row Level Security scopes every query to
 * the signed-in user, and the database fills in user_id, so the app never sends it.
 * Top-level fields map camelCase ↔ snake_case; nested JSON (sale lines) is kept as is.
 */
export class SupabaseRepository<T extends { id: string }> {
  private readonly client: SupabaseClient;
  private readonly tabla: string;
  private readonly omitir: Set<string>;
  private readonly soloAlta: boolean;

  constructor(client: SupabaseClient, tabla: string, opciones: Opciones = {}) {
    this.client = client;
    this.tabla = tabla;
    this.omitir = new Set(["user_id", ...(opciones.omitir ?? [])]);
    this.soloAlta = opciones.soloAlta ?? false;
  }

  async findAll(): Promise<T[]> {
    const filas: Record<string, unknown>[] = [];
    // Page by primary key until a short page: one request would stop at 1000 rows.
    for (let desde = 0; ; desde += PAGINA) {
      const { data, error } = await this.client
        .from(this.tabla)
        .select("*")
        .order("id")
        .range(desde, desde + PAGINA - 1);
      if (error) {
        throw new Error(`No se pudo leer ${this.tabla}: ${error.message}`);
      }
      filas.push(...data);
      if (data.length < PAGINA) {
        return filas.map((fila) => this.aRegistro(fila));
      }
    }
  }

  async save(registro: T): Promise<void> {
    const fila = this.aFila(registro);
    const { error } = this.soloAlta
      ? await this.client.from(this.tabla).insert(fila)
      : await this.client.from(this.tabla).upsert(fila, { onConflict: "user_id,id" });
    if (error) {
      throw new Error(`No se pudo guardar en ${this.tabla}: ${error.message}`);
    }
  }

  /**
   * Saves many records in batches, by id: running it again changes nothing. Append-only
   * collections skip records that already exist (ON CONFLICT DO NOTHING needs no UPDATE).
   */
  async saveAll(registros: T[]): Promise<void> {
    for (let desde = 0; desde < registros.length; desde += LOTE) {
      const filas = registros.slice(desde, desde + LOTE).map((registro) => this.aFila(registro));
      const { error } = await this.client
        .from(this.tabla)
        .upsert(filas, { onConflict: "user_id,id", ignoreDuplicates: this.soloAlta });
      if (error) {
        throw new Error(`No se pudo guardar en ${this.tabla}: ${error.message}`);
      }
    }
  }

  async remove(id: string): Promise<void> {
    const { error } = await this.client.from(this.tabla).delete().eq("id", id);
    if (error) {
      throw new Error(`No se pudo borrar de ${this.tabla}: ${error.message}`);
    }
  }

  private aFila(registro: T): Record<string, unknown> {
    return Object.fromEntries(Object.entries(registro).map(([key, value]) => [aSnake(key), value]));
  }

  private aRegistro(fila: Record<string, unknown>): T {
    const entradas = Object.entries(fila)
      .filter(([columna]) => !this.omitir.has(columna))
      .map(([columna, value]) => [
        aCamel(columna),
        FECHAS.has(columna) && typeof value === "string" ? new Date(value).toISOString() : value,
      ]);
    return Object.fromEntries(entradas) as T;
  }
}

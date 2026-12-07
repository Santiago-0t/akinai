import { test as base, expect, type Page } from "@playwright/test";

/** Records as the app stores them in localStorage (see each module's infrastructure folder). */
export type Seed = {
  productos?: object[];
  clientes?: object[];
  proveedores?: object[];
  ventas?: object[];
  compras?: object[];
  movimientos?: object[];
};

export const producto = (overrides: Record<string, unknown> = {}) => ({
  id: "p1",
  creadoEn: "2026-11-01T00:00:00.000Z",
  codigo: "CUA-A5",
  nombre: "Cuaderno A5",
  categoria: "Papelería",
  unidad: "und",
  precio: 11900,
  stock: 40,
  stockMinimo: 5,
  descripcion: "",
  tarifaIva: 19,
  costo: 0,
  ...overrides,
});

export const cliente = (overrides: Record<string, unknown> = {}) => ({
  id: "c1",
  creadoEn: "2026-11-01T00:00:00.000Z",
  nombre: "Ferretería El Roble",
  tipoDocumento: "NIT",
  numeroDocumento: "900123456-7",
  email: "",
  telefono: "",
  ciudad: "",
  notas: "",
  ...overrides,
});

export const proveedor = (overrides: Record<string, unknown> = {}) => ({
  ...cliente({ id: "s1", nombre: "Papelería Central S.A.S.", numeroDocumento: "900555123-4" }),
  contacto: "",
  ...overrides,
});

/** The three products used across the sale and IVA scenarios: 19 %, 5 % and exempt. */
export const catalogoIva = () => [
  producto({ id: "p1", costo: 8000 }),
  producto({ id: "p2", codigo: "ARR-01", nombre: "Arroz 1 kg", precio: 10500, tarifaIva: 5 }),
  producto({ id: "p3", codigo: "LIB-01", nombre: "Libro de lectura", precio: 5000, tarifaIva: 0, stock: 9 }),
];

const KEYS: Record<keyof Seed, string> = {
  productos: "akinai.productos",
  clientes: "akinai.clientes",
  proveedores: "akinai.proveedores",
  ventas: "akinai.ventas",
  compras: "akinai.compras",
  movimientos: "akinai.movimientos",
};

type Fixtures = {
  /** Writes the records before any page script runs; call before page.goto. */
  seed: (data: Seed) => Promise<void>;
  /** Reads a stored collection back. */
  stored: <T = Record<string, unknown>>(key: keyof Seed) => Promise<T[]>;
};

export const test = base.extend<Fixtures>({
  page: async ({ page }, use) => {
    // The sakura intro plays once per session; tests skip it unless they test it.
    await page.addInitScript(() => {
      if (!sessionStorage.getItem("e2e.keep-intro")) {
        sessionStorage.setItem("akinai.intro", "visto");
      }
    });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      // An HTTP error answered by the Supabase API (wrong password: 400, duplicate: 422) is
      // an expected outcome the page handles, not a bug; any other console error fails the test.
      const respuestaDeSupabase =
        message.text().startsWith("Failed to load resource") && message.location().url.includes(":54321/");
      if (message.type() === "error" && !respuestaDeSupabase) {
        errors.push(message.text());
      }
    });
    await use(page);
    expect(errors, "no errors in the browser console").toEqual([]);
  },
  seed: async ({ page }, use) => {
    await use(async (data) => {
      const entries = Object.entries(data).map(([key, value]) => [KEYS[key as keyof Seed], JSON.stringify(value)]);
      // Only on the first load: later reloads keep what the app itself saved.
      await page.addInitScript((pairs: string[][]) => {
        if (sessionStorage.getItem("e2e.seeded")) {
          return;
        }
        for (const [key, value] of pairs) {
          localStorage.setItem(key, value);
        }
        sessionStorage.setItem("e2e.seeded", "1");
      }, entries);
    });
  },
  stored: async ({ page }, use) => {
    await use(async (key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "[]"), KEYS[key]));
  },
});

export { expect };

/** Picks an option of the app's custom Select (a combobox button with a popover list). */
export async function choose(page: Page, comboboxId: string, value: string) {
  const combobox = page.locator(`#${comboboxId}`);
  const listId = await combobox.getAttribute("aria-controls");
  await combobox.click();
  await page.locator(`[id="${listId}"] [data-value="${value}"]`).click();
}

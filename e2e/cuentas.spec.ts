import type { Page } from "@playwright/test";
import { cliente, expect, producto, test } from "./fixtures.ts";

/**
 * Account flows against the local Supabase (`npm run db:start` + `npm run db:env`).
 * Without it these tests are skipped: the rest of the suite runs in demo mode.
 */
const SUPABASE = "http://127.0.0.1:54321";
const MAILPIT = "http://127.0.0.1:54324";

test.beforeAll(async () => {
  const arriba = await fetch(`${SUPABASE}/auth/v1/health`).then((r) => r.status < 500, () => false);
  test.skip(!arriba, "Local Supabase is not running (npm run db:start).");
});

const nuevoCorreo = () => `e2e-${crypto.randomUUID().slice(0, 12)}@akinai.test`;
const CLAVE = "akinai2026";

async function registrar(page: Page, email: string, password = CLAVE) {
  await page.goto("/registro");
  await page.getByLabel("Correo", { exact: true }).fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByLabel("Repita la contraseña").fill(password);
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

async function entrar(page: Page, email: string, password = CLAVE) {
  await page.goto("/login");
  await page.getByLabel("Correo", { exact: true }).fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
}

async function crearProducto(page: Page, nombre: string) {
  await page.goto("/productos");
  await page.getByRole("button", { name: /^(Registrar|Nuevo) producto$/ }).first().click();
  const form = page.getByRole("dialog");
  await form.locator("#producto-codigo").fill(nombre.slice(0, 8).toUpperCase());
  await form.locator("#producto-nombre").fill(nombre);
  await form.locator("#producto-precio").fill("11900");
  await form.getByRole("button", { name: "Registrar producto" }).click();
  await expect(page.getByRole("status")).toHaveText(`Se registró ${nombre}.`);
}

/** Signs out and waits until the app is back in demo mode. */
async function salir(page: Page) {
  await header(page).getByRole("button", { name: "Salir" }).click();
  await expect(header(page)).toContainText("Modo demo");
}

/** The app's header (the one with the module navigation), not a page's own <header>. */
const header = (page: Page) => page.locator("header").filter({ has: page.getByRole("navigation", { name: "Módulos" }) });

test.describe("Cuentas", () => {
  test("signing up enters the account; its data lives in Supabase, apart from the demo", async ({ page, seed, stored }) => {
    await seed({ productos: [producto({ nombre: "Del demo" })] });
    await page.goto("/productos");
    await expect(page.locator("main tbody tr")).toHaveText([/Del demo/]);
    await expect(page.getByRole("complementary", { name: "Modo demo" })).toBeVisible();

    const email = nuevoCorreo();
    await registrar(page, email);
    await expect(header(page)).toContainText(email);
    await expect(header(page)).not.toContainText("Modo demo");
    // This test keeps demo and account apart: decline bringing the demo data along.
    await page.getByRole("dialog", { name: "¿Pasar los datos del modo demo?" }).getByRole("button", { name: "Ahora no" }).click();

    // A new account starts empty: the demo product is not there.
    await page.goto("/productos");
    await expect(page.getByText("Aún no hay productos")).toBeVisible();
    await crearProducto(page, "De la cuenta");
    expect((await stored<{ nombre: string }>("productos")).map((p) => p.nombre)).toEqual(["Del demo"]);

    // Signing out returns to the demo data, untouched.
    await salir(page);
    await expect(page.locator("main tbody tr")).toHaveText([/Del demo/]);

    // Back in, the account's data is there again.
    await entrar(page, email);
    await expect(header(page)).toContainText(email);
    await page.goto("/productos");
    await expect(page.locator("main tbody tr")).toHaveText([/De la cuenta/]);
  });

  test("the session survives a reload", async ({ page }) => {
    const email = nuevoCorreo();
    await registrar(page, email);
    await page.reload();
    await expect(header(page)).toContainText(email);
  });

  test("another account never sees this one's data", async ({ page }) => {
    await registrar(page, nuevoCorreo());
    await crearProducto(page, "Privado");
    await salir(page);
    await registrar(page, nuevoCorreo());
    await page.goto("/productos");
    await expect(page.getByText("Aún no hay productos")).toBeVisible();
  });

  test("the strength meter follows the new password", async ({ page }) => {
    await page.goto("/registro");
    const clave = page.getByLabel("Contraseña", { exact: true });
    for (const [valor, fuerza] of [["abc", "Débil"], ["akinai20", "Aceptable"], ["Akinai20", "Buena"], ["Akinai-2026!", "Fuerte"]]) {
      await clave.fill(valor);
      await expect(page.getByText(`Fuerza: ${fuerza}`)).toBeVisible();
    }
  });

  test("success shows a ✓ before entering; a rejection shakes the card", async ({ page }) => {
    const email = nuevoCorreo();
    await page.goto("/registro");
    await page.getByLabel("Correo", { exact: true }).fill(email);
    await page.getByLabel("Contraseña", { exact: true }).fill(CLAVE);
    await page.getByLabel("Repita la contraseña").fill(CLAVE);
    await page.getByRole("button", { name: "Crear cuenta" }).click();
    await expect(page.getByRole("button", { name: "¡Listo!" })).toBeVisible();
    await expect(page).toHaveURL(/\/dashboard$/);
    await salir(page);

    await entrar(page, email, "equivocada9");
    await expect(page.getByRole("alert")).toBeVisible();
    const sacudidas = await page.getByRole("main").evaluate((el) =>
      el.getAnimations().filter((a) => (a.effect as KeyframeEffect).getKeyframes().some((k) => String(k.transform).includes("translateX"))).length,
    );
    expect(sacudidas).toBe(1);
  });

  test("with reduced motion nothing shakes and success moves on at once", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const email = nuevoCorreo();
    await registrar(page, email);
    await salir(page);
    await entrar(page, email, "equivocada9");
    await expect(page.getByRole("alert")).toBeVisible();
    expect(await page.getByRole("main").evaluate((el) => el.getAnimations().length)).toBe(0);
  });

  test("the forms check their fields before calling the server", async ({ page }) => {
    await page.goto("/registro");
    await page.getByLabel("Correo", { exact: true }).fill("no-es-correo");
    await page.getByLabel("Contraseña", { exact: true }).fill("corta1");
    await page.getByLabel("Repita la contraseña").fill("otra");
    await page.getByRole("button", { name: "Crear cuenta" }).click();
    await expect(page.locator("#cuenta-email-error")).toHaveText("Escriba un correo válido, por ejemplo nombre@empresa.com.");
    await expect(page.locator("#cuenta-password-error")).toHaveText("La contraseña debe tener al menos 8 caracteres.");
    await expect(page.locator("#cuenta-confirmacion-error")).toHaveText("Las contraseñas no coinciden.");
  });

  test("wrong password and duplicate account get clear messages", async ({ page }) => {
    const email = nuevoCorreo();
    await registrar(page, email);
    await salir(page);

    await entrar(page, email, "equivocada9");
    await expect(page.getByRole("alert")).toHaveText("El correo o la contraseña no son correctos.");

    await page.goto("/registro");
    await page.getByLabel("Correo", { exact: true }).fill(email);
    await page.getByLabel("Contraseña", { exact: true }).fill(CLAVE);
    await page.getByLabel("Repita la contraseña").fill(CLAVE);
    await page.getByRole("button", { name: "Crear cuenta" }).click();
    await expect(page.getByRole("alert")).toHaveText("Ya existe una cuenta con este correo. Entre o recupere su contraseña.");
  });

  test("password recovery by email sets a new password", async ({ page }) => {
    const email = nuevoCorreo();
    await registrar(page, email);
    await salir(page);

    await page.goto("/recuperar");
    await page.getByLabel("Correo", { exact: true }).fill(email);
    await page.getByRole("button", { name: "Enviar enlace" }).click();
    await expect(page.getByRole("status")).toContainText("Si existe una cuenta con");

    // Read the email from the local Mailpit inbox and follow its link.
    let enlace = "";
    await expect(async () => {
      const busqueda = await (await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`)).json();
      const id = busqueda.messages?.[0]?.ID;
      expect(id).toBeTruthy();
      const mensaje = await (await fetch(`${MAILPIT}/api/v1/message/${id}`)).json();
      enlace = /href="([^"]+)"/.exec(mensaje.HTML)?.[1]?.replaceAll("&amp;", "&") ?? "";
      expect(enlace).toContain("/auth/v1/verify");
    }).toPass({ timeout: 10000 });

    await page.goto(enlace);
    await expect(page).toHaveURL(/\/restablecer/);
    await expect(page.getByRole("heading", { name: "Nueva contraseña" })).toBeVisible();
    await page.getByLabel("Nueva contraseña").fill("nuevaClave77");
    await page.getByLabel("Repita la contraseña").fill("nuevaClave77");
    await page.getByRole("button", { name: "Guardar contraseña" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    await salir(page);
    await entrar(page, email, CLAVE);
    await expect(page.getByRole("alert")).toHaveText("El correo o la contraseña no son correctos.");
    await entrar(page, email, "nuevaClave77");
    await expect(header(page)).toContainText(email);
  });

  test("asking twice for a registered email answers the same as for an unknown one", async ({ page }) => {
    const email = nuevoCorreo();
    await registrar(page, email);
    await salir(page);
    for (let vez = 0; vez < 2; vez++) {
      await page.goto("/recuperar");
      await page.getByLabel("Correo", { exact: true }).fill(email);
      await page.getByRole("button", { name: "Enviar enlace" }).click();
      // The second request is rate-limited by Supabase only because the account exists:
      // the page must not tell the difference.
      await expect(page.getByRole("status")).toContainText("Si existe una cuenta con");
    }
  });

  test("the recovery page answers the same for an unknown email", async ({ page }) => {
    await page.goto("/recuperar");
    await page.getByLabel("Correo", { exact: true }).fill(nuevoCorreo());
    await page.getByRole("button", { name: "Enviar enlace" }).click();
    await expect(page.getByRole("status")).toContainText("Si existe una cuenta con");
  });

  test.describe("pasar los datos del modo demo", () => {
    const dialogo = (page: Page) => page.getByRole("dialog", { name: "¿Pasar los datos del modo demo?" });
    const despues = (page: Page) => page.getByRole("dialog", { name: "Datos pasados a su cuenta" });

    test("a new account is offered the demo data and gets it", async ({ page, seed, stored }) => {
      await seed({ productos: [producto({ nombre: "Del demo" })], clientes: [cliente()] });
      await registrar(page, nuevoCorreo());
      await expect(dialogo(page)).toContainText("1 producto y 1 cliente");
      await dialogo(page).getByRole("button", { name: "Pasar a mi cuenta" }).click();
      // Second step: keep or delete the browser's copy. Keeping it here.
      await expect(despues(page)).toContainText("Se pasaron 1 producto y 1 cliente a su cuenta.");
      await despues(page).getByRole("button", { name: "Conservar la copia" }).click();
      // The notice (role status), not the closing dialog that still shows the text while it animates out.
      await expect(page.getByRole("status").filter({ hasText: "Se pasaron 1 producto y 1 cliente a su cuenta." })).toBeVisible();

      await page.goto("/productos");
      await expect(page.locator("main tbody tr")).toHaveText([/Del demo/]);
      // The browser's demo copy stays.
      expect((await stored("productos")).length).toBe(1);
      // Already imported: not offered again.
      await page.reload();
      await expect(page.locator("main tbody tr")).toHaveText([/Del demo/]);
      await expect(dialogo(page)).toHaveCount(0);
    });

    test("after importing, the browser's demo copy can be deleted for the next person", async ({ page, seed, stored }) => {
      await seed({ productos: [producto({ nombre: "Del demo" })] });
      await registrar(page, nuevoCorreo());
      await dialogo(page).getByRole("button", { name: "Pasar a mi cuenta" }).click();
      await despues(page).getByRole("button", { name: "Borrar del navegador" }).click();
      await expect(
        page.getByRole("status").filter({ hasText: "Se pasó 1 producto a su cuenta y se borró la copia de este navegador." }),
      ).toBeVisible();
      expect(await stored("productos")).toEqual([]);

      await page.goto("/productos");
      await expect(page.locator("main tbody tr")).toHaveText([/Del demo/]);
      // Signed out, this browser's demo mode is empty: nothing left for the next person.
      await salir(page);
      await expect(page.getByText("Aún no hay productos")).toBeVisible();
    });

    test("'Ahora no' is remembered", async ({ page, seed }) => {
      await seed({ productos: [producto()] });
      await registrar(page, nuevoCorreo());
      await dialogo(page).getByRole("button", { name: "Ahora no" }).click();
      await expect(dialogo(page)).toHaveCount(0);
      await page.reload();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Dashboard");
      await expect(dialogo(page)).toHaveCount(0);
    });

    test("an account that already has data is not offered anything", async ({ page, seed }) => {
      const email = nuevoCorreo();
      await registrar(page, email);
      await crearProducto(page, "Ya existe");
      await salir(page);
      await seed({ productos: [producto({ nombre: "Del demo" })] });
      await page.reload();
      await entrar(page, email);
      await expect(header(page)).toContainText(email);
      await page.goto("/productos");
      await expect(page.locator("main tbody tr")).toHaveText([/Ya existe/]);
      await expect(dialogo(page)).toHaveCount(0);
    });
  });
});

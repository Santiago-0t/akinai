import { describe, expect, it } from "vitest";
import { fuerzaClave, mensajeDeError, validateEmail, validatePassword, validateRegistro } from "./credenciales.ts";

describe("validateEmail", () => {
  it("accepts a normal address", () => {
    expect(validateEmail("santiago@akinai.co")).toBeUndefined();
  });

  it.each(["", "   "])("requires an email (%j)", (email) => {
    expect(validateEmail(email)).toBe("Escriba su correo.");
  });

  it.each(["santiago", "santiago@", "@akinai.co", "san tiago@akinai.co"])("rejects %s", (email) => {
    expect(validateEmail(email)).toBe("Escriba un correo válido, por ejemplo nombre@empresa.com.");
  });
});

describe("validatePassword", () => {
  it("accepts 8+ characters with letters and digits", () => {
    expect(validatePassword("akinai2026")).toBeUndefined();
  });

  it("requires at least 8 characters", () => {
    expect(validatePassword("abc123")).toBe("La contraseña debe tener al menos 8 caracteres.");
  });

  it.each(["solamenteletras", "1234567890", "ñññññññ1"])("requires letters (a–z) and digits (%s)", (password) => {
    expect(validatePassword(password)).toBe("La contraseña debe combinar letras y números.");
  });
});

describe("validateRegistro", () => {
  it("checks every field and that both passwords match", () => {
    expect(validateRegistro({ email: "x", password: "corta1", confirmacion: "otra" })).toEqual({
      email: "Escriba un correo válido, por ejemplo nombre@empresa.com.",
      password: "La contraseña debe tener al menos 8 caracteres.",
      confirmacion: "Las contraseñas no coinciden.",
    });
    expect(validateRegistro({ email: "a@b.co", password: "akinai2026", confirmacion: "akinai2026" })).toEqual({});
  });
});

describe("mensajeDeError", () => {
  it.each([
    ["invalid_credentials", "El correo o la contraseña no son correctos."],
    ["user_already_exists", "Ya existe una cuenta con este correo. Entre o recupere su contraseña."],
    ["email_exists", "Ya existe una cuenta con este correo. Entre o recupere su contraseña."],
    ["email_not_confirmed", "Confirme su correo con el enlace que le enviamos antes de entrar."],
    ["weak_password", "La contraseña es muy débil: use al menos 8 caracteres con letras y números."],
    ["same_password", "La nueva contraseña debe ser distinta de la anterior."],
    ["over_email_send_rate_limit", "Se enviaron demasiados correos. Espere unos minutos e inténtelo de nuevo."],
    ["over_request_rate_limit", "Demasiados intentos. Espere unos minutos e inténtelo de nuevo."],
  ])("translates %s", (code, mensaje) => {
    expect(mensajeDeError({ code, message: "English text" })).toBe(mensaje);
  });

  it("falls back to a generic message without leaking the raw error", () => {
    expect(mensajeDeError({ code: "something_new", message: "internal detail" })).toBe(
      "No se pudo completar la operación. Inténtelo de nuevo.",
    );
    expect(mensajeDeError(new TypeError("Failed to fetch"))).toBe(
      "No hay conexión con el servidor. Revise su internet e inténtelo de nuevo.",
    );
  });
});

describe("fuerzaClave", () => {
  it("is empty without a password", () => {
    expect(fuerzaClave("")).toEqual({ nivel: 0, etiqueta: "" });
  });

  it("is weak while the password breaks the rule", () => {
    expect(fuerzaClave("abc")).toEqual({ nivel: 1, etiqueta: "Débil" });
    expect(fuerzaClave("solamenteletras")).toEqual({ nivel: 1, etiqueta: "Débil" });
  });

  it("is acceptable when it just meets the rule", () => {
    expect(fuerzaClave("akinai20")).toEqual({ nivel: 2, etiqueta: "Aceptable" });
  });

  it("is good with more length or variety", () => {
    expect(fuerzaClave("akinai2026x")).toEqual({ nivel: 3, etiqueta: "Buena" });
    expect(fuerzaClave("Akinai20")).toEqual({ nivel: 3, etiqueta: "Buena" });
  });

  it("is strong with length and variety together", () => {
    expect(fuerzaClave("Akinai-2026!")).toEqual({ nivel: 4, etiqueta: "Fuerte" });
  });
});

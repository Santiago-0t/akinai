import { describe, expect, it } from "vitest";
import { validateCliente, type ClienteInput } from "./cliente.ts";

const valid: ClienteInput = {
  nombre: "Ferretería El Roble",
  tipoDocumento: "NIT",
  numeroDocumento: "900123456-7",
  email: "compras@elroble.co",
  telefono: "+57 300 123 4567",
  ciudad: "Medellín",
  notas: "",
};

describe("validateCliente", () => {
  it("accepts a complete client", () => {
    expect(validateCliente(valid)).toEqual({});
  });

  it("accepts a client with only the required fields", () => {
    expect(
      validateCliente({ ...valid, email: "", telefono: "", ciudad: "", notas: "" }),
    ).toEqual({});
  });

  it("requires the name", () => {
    expect(validateCliente({ ...valid, nombre: "   " })).toEqual({
      nombre: "El nombre es obligatorio.",
    });
  });

  it("limits the name to 120 characters", () => {
    expect(validateCliente({ ...valid, nombre: "a".repeat(121) })).toEqual({
      nombre: "El nombre admite como máximo 120 caracteres.",
    });
  });

  it("requires the document number", () => {
    expect(validateCliente({ ...valid, numeroDocumento: "" })).toEqual({
      numeroDocumento: "El número de documento es obligatorio.",
    });
  });

  it("accepts only digits and a hyphen in a NIT", () => {
    expect(validateCliente({ ...valid, numeroDocumento: "900.123.456" })).toEqual({
      numeroDocumento: "El NIT solo admite números y guion, por ejemplo 900123456-7.",
    });
  });

  it("accepts only digits in a cédula de ciudadanía", () => {
    expect(validateCliente({ ...valid, tipoDocumento: "CC", numeroDocumento: "1020-30" })).toEqual({
      numeroDocumento: "La cédula solo admite números.",
    });
    expect(validateCliente({ ...valid, tipoDocumento: "CC", numeroDocumento: "1020304050" })).toEqual({});
  });

  it("accepts letters and digits in a cédula de extranjería or passport", () => {
    expect(validateCliente({ ...valid, tipoDocumento: "PAS", numeroDocumento: "AB123456" })).toEqual({});
    expect(validateCliente({ ...valid, tipoDocumento: "CE", numeroDocumento: "E-1234" })).toEqual({
      numeroDocumento: "Use solo letras y números.",
    });
  });

  it("rejects names with symbols outside letters, digits, spaces and . , - & ' ( )", () => {
    expect(validateCliente({ ...valid, nombre: "Pérez & Cía. S.A.S." })).toEqual({});
    expect(validateCliente({ ...valid, nombre: "Roble */ <b>" })).toEqual({
      nombre: "Use solo letras, números, espacios y . , - & ' ( )",
    });
  });

  it("rejects cities with digits or symbols", () => {
    expect(validateCliente({ ...valid, ciudad: "Bogotá, D.C." })).toEqual({});
    expect(validateCliente({ ...valid, ciudad: "Armenia, Quindío" })).toEqual({});
    expect(validateCliente({ ...valid, ciudad: "Cali 2" })).toEqual({
      ciudad: "Use solo letras, espacios y . , - '",
    });
  });

  it("rejects an invalid email", () => {
    expect(validateCliente({ ...valid, email: "compras@elroble" })).toEqual({
      email: "Escriba un email válido, por ejemplo nombre@empresa.com.",
    });
  });

  it("rejects a phone with too few digits", () => {
    expect(validateCliente({ ...valid, telefono: "12345" })).toEqual({
      telefono: "El teléfono debe tener entre 7 y 15 dígitos.",
    });
  });

  it("rejects a phone with letters", () => {
    expect(validateCliente({ ...valid, telefono: "300-ABC-4567" })).toEqual({
      telefono: "Use solo números, espacios, guiones y el signo +.",
    });
  });

  it("limits notes to 500 characters", () => {
    expect(validateCliente({ ...valid, notas: "a".repeat(501) })).toEqual({
      notas: "Las notas admiten como máximo 500 caracteres.",
    });
  });

  it("reports every invalid field at once", () => {
    expect(
      Object.keys(validateCliente({ ...valid, nombre: "", numeroDocumento: "", email: "x" })),
    ).toEqual(["nombre", "numeroDocumento", "email"]);
  });
});

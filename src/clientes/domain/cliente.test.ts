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

  it("rejects document numbers with symbols other than hyphens", () => {
    expect(validateCliente({ ...valid, numeroDocumento: "900.123.456" })).toEqual({
      numeroDocumento: "Use solo letras, números y guiones.",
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

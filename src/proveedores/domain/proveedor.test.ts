import { describe, expect, it } from "vitest";
import { emptyProveedorInput, normalizeProveedorInput, validateProveedor, type ProveedorInput } from "./proveedor.ts";

const valid: ProveedorInput = {
  nombre: "Papelería Central S.A.S.",
  tipoDocumento: "NIT",
  numeroDocumento: "900555123-4",
  contacto: "Laura Gómez",
  email: "ventas@papeleriacentral.co",
  telefono: "604 444 5566",
  ciudad: "Medellín",
  notas: "",
};

describe("validateProveedor", () => {
  it("accepts a complete supplier", () => {
    expect(validateProveedor(valid)).toEqual({});
  });

  it("starts as a company: NIT by default", () => {
    expect(emptyProveedorInput().tipoDocumento).toBe("NIT");
  });

  it("applies the same rules as clients to the shared fields", () => {
    expect(validateProveedor({ ...valid, nombre: "", numeroDocumento: "90A", email: "x@" })).toEqual({
      nombre: "El nombre es obligatorio.",
      numeroDocumento: "El NIT solo admite números y guion, por ejemplo 900123456-7.",
      email: "Escriba un email válido, por ejemplo nombre@empresa.com.",
    });
  });

  it("accepts an empty contact person", () => {
    expect(validateProveedor({ ...valid, contacto: "" })).toEqual({});
  });

  it("validates the contact person's name", () => {
    expect(validateProveedor({ ...valid, contacto: "Laura <script>" })).toEqual({
      contacto: "Use solo letras, números, espacios y . , - & ' ( )",
    });
    expect(validateProveedor({ ...valid, contacto: "a".repeat(121) })).toEqual({
      contacto: "El contacto admite como máximo 120 caracteres.",
    });
  });
});

describe("normalizeProveedorInput", () => {
  it("trims text, uppercases the document and lowercases the email", () => {
    expect(
      normalizeProveedorInput({ ...valid, contacto: "  Laura Gómez ", email: " Ventas@X.CO ", numeroDocumento: " 900555123-4 " }),
    ).toMatchObject({ contacto: "Laura Gómez", email: "ventas@x.co", numeroDocumento: "900555123-4" });
  });
});

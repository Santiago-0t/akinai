import { describe, expect, it } from "vitest";
import { CHARSETS, isAllowed, sanitize } from "./charset.ts";

describe("sanitize", () => {
  it("keeps only digits and dots in prices", () => {
    expect(sanitize(CHARSETS.precio, "1a2*.5/00 ")).toBe("12.500");
  });

  it("keeps only digits in whole numbers", () => {
    expect(sanitize(CHARSETS.entero, "-4.5e2 ")).toBe("452");
  });

  it("uppercases codes and keeps letters, digits and hyphens", () => {
    expect(sanitize(CHARSETS.codigo, "cua-a5/*ñ ")).toBe("CUA-A5");
  });

  it("keeps letters with accents, digits, spaces and business punctuation in names", () => {
    expect(sanitize(CHARSETS.nombre, "Pérez & Cía. S.A.S. (Ñuñoa) 'Río' #1 <b>*/@")).toBe(
      "Pérez & Cía. S.A.S. (Ñuñoa) 'Río' 1 b",
    );
  });

  it("keeps letters, digits, spaces and hyphens in categories", () => {
    expect(sanitize(CHARSETS.categoria, "Útiles-2 / Aseo!")).toBe("Útiles-2  Aseo");
  });

  it("keeps letters, spaces, commas, dots, hyphens and apostrophes in cities", () => {
    expect(sanitize(CHARSETS.ciudad, "Bogotá, D.C. 1 / Sant'Ana-Sur")).toBe("Bogotá, D.C.   Sant'Ana-Sur");
  });

  it("keeps the characters of an email address and drops spaces", () => {
    expect(sanitize(CHARSETS.email, "ana.pérez+1 @mail.co!")).toBe("ana.prez+1@mail.co");
  });

  it("allows + only at the start of a phone number", () => {
    expect(sanitize(CHARSETS.telefono, "+57 (300) 123-45+67 ext")).toBe("+57 300 123-4567 ");
  });

  it("keeps only digits for a cédula, digits and hyphens for a NIT, letters and digits otherwise", () => {
    expect(sanitize(CHARSETS.documentoNumerico, "1.020-304 050a")).toBe("1020304050");
    expect(sanitize(CHARSETS.documentoNit, "900.123.456-7 ")).toBe("900123456-7");
    expect(sanitize(CHARSETS.documentoAlfanumerico, "ab-12 34*")).toBe("AB1234");
  });
});

describe("isAllowed", () => {
  it("is true when every character is allowed", () => {
    expect(isAllowed(CHARSETS.nombre, "Café Altamira S.A.S.")).toBe(true);
    expect(isAllowed(CHARSETS.telefono, "+57 300 123-4567")).toBe(true);
  });

  it("is false when any character is not allowed", () => {
    expect(isAllowed(CHARSETS.nombre, "Café <Altamira>")).toBe(false);
    expect(isAllowed(CHARSETS.telefono, "300+123")).toBe(false);
  });

  it("accepts an empty value; whether a field is required is checked elsewhere", () => {
    expect(isAllowed(CHARSETS.nombre, "")).toBe(true);
  });
});

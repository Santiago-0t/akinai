import { describe, expect, it } from "vitest";
import { sentence } from "./text.ts";

describe("sentence", () => {
  it("ends the text with one period", () => {
    expect(sentence("Se registró a Café Altamira")).toBe("Se registró a Café Altamira.");
  });

  it("does not double the period of a name that already ends with one", () => {
    expect(sentence("Se registró a Papelería Central S.A.S.")).toBe("Se registró a Papelería Central S.A.S.");
  });
});

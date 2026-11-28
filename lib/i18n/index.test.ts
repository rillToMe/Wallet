import { describe, expect, it } from "vitest";
import { id } from "./id";
import { getTranslator, isLanguage, resolveLanguage } from ".";

describe("interface language", () => {
  it("defaults to Indonesian and only accepts supported languages", () => {
    expect(resolveLanguage(undefined)).toBe("id");
    expect(resolveLanguage("id-ID")).toBe("id");
    expect(resolveLanguage("en")).toBe("en");
    expect(isLanguage("fr")).toBe(false);
    expect(isLanguage({ language: "en" })).toBe(false);
  });

  it("keeps all interpolation parameters in every translation", () => {
    const parameters = (text: string) => text.match(/\{\w+\}/g)?.sort() ?? [];
    for (const [source, translation] of Object.entries(id)) {
      expect(translation.trim(), source).not.toBe("");
      expect(parameters(translation), source).toEqual(parameters(source));
    }
  });

  it("uses the complete English message and replaces values without numeric conversion", () => {
    const values = { amount: "Rp1.234.567", count: 9000000000000000n };
    expect(getTranslator("en")("{count} days", values)).toBe("9000000000000000 days");
    expect(getTranslator("id")("{count} days", values)).toBe("9000000000000000 hari");
    expect(getTranslator("id")("e.g. {value}", { value: values.amount })).toBe("Contoh: Rp1.234.567");
  });

  it("does not interpret user values as additional message parameters", () => {
    expect(getTranslator("id")("Open profile for {name}", { name: "{count}<script>" })).toBe("Buka profil {count}<script>");
  });
});

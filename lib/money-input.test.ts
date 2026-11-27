import { describe, expect, it } from "vitest";
import { formatMoneyInput, parseMoneyInput, moneyInputCaret } from "./money-input";
import { parseMinorUnits } from "./domain/money";

describe("money input formatting", () => {
  it.each([
    ["", ""],
    ["0", "0"],
    ["999", "999"],
    ["1000", "1.000"],
    ["100000", "100.000"],
    ["1234567", "1.234.567"],
    ["9000000000000000", "9.000.000.000.000.000"],
    ["1234.50", "1.234,50"],
    ["10.", "10,"],
  ])("formats %s as %s without numeric conversion", (value, expected) => {
    expect(formatMoneyInput(value)).toBe(expected);
    expect(parseMoneyInput(expected)).toBe(value);
  });

  it("respects the display locale independently of currency", () => {
    expect(formatMoneyInput("1234.50", "en-US")).toBe("1,234.50");
    expect(parseMoneyInput("1,234.50", "en-US")).toBe("1234.50");
    expect(parseMoneyInput(",5")).toBe("0.5");
    expect(parseMoneyInput(".5", "en-US")).toBe("0.5");
  });

  it.each(["-100", "1e3", "100abc", "1,2,3", "Rp100.000"])("rejects invalid input %s", (value) => {
    expect(parseMoneyInput(value)).toBeNull();
  });

  it("preserves exact stored amounts and leaves precision validation to the domain", () => {
    expect(parseMinorUnits(parseMoneyInput("100.000") ?? "", "IDR")).toBe(100000n);
    expect(parseMinorUnits(parseMoneyInput("1.234,56") ?? "", "USD")).toBe(123456n);
    expect(parseMinorUnits(parseMoneyInput("9.000.000.000.000.000") ?? "", "IDR")).toBe(9000000000000000n);
    expect(parseMoneyInput("10,755")).toBe("10.755");
    expect(() => parseMinorUnits(parseMoneyInput("10,755") ?? "", "USD")).toThrow();
    expect(() => parseMinorUnits(parseMoneyInput("10,5") ?? "", "IDR")).toThrow();
  });

  it("preserves exchange-rate precision in both locales", () => {
    const rate = "16000.1234567890";
    expect(formatMoneyInput(rate, "id-ID")).toBe("16.000,1234567890");
    expect(formatMoneyInput(rate, "en-US")).toBe("16,000.1234567890");
    expect(parseMoneyInput(formatMoneyInput(rate, "id-ID"), "id-ID")).toBe(rate);
    expect(parseMoneyInput(formatMoneyInput(rate, "en-US"), "en-US")).toBe(rate);
  });

  it.each([
    ["1000", 4, "1.000", 5],
    ["1.0000", 6, "10.000", 6],
    ["1.2000", 3, "12.000", 2],
    ["1000", 0, "1.000", 0],
    [",5", 2, "0,5", 3],
  ])("keeps the caret near the edited digits in %s", (value, position, formatted, expected) => {
    expect(moneyInputCaret(value, position, formatted)).toBe(expected);
  });
});

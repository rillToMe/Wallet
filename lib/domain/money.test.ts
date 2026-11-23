import { describe, expect, it } from "vitest";
import {
  addMoney,
  compareMoney,
  divideFloor,
  formatMoney,
  MAX_MINOR,
  MoneyError,
  negate,
  parseMinorUnits,
  subMoney,
  sumMoney,
  zeroMoney,
} from "./money";

describe("parseMinorUnits (PRD AC-01, §15.1)", () => {
  it("parses IDR without fractional units", () => {
    expect(parseMinorUnits("12500", "IDR")).toBe(12500n);
    expect(parseMinorUnits("0", "IDR")).toBe(0n);
    expect(parseMinorUnits("1500000", "IDR")).toBe(1500000n);
  });

  it("parses USD into cents", () => {
    expect(parseMinorUnits("12.50", "USD")).toBe(1250n);
    expect(parseMinorUnits("12.5", "USD")).toBe(1250n);
    expect(parseMinorUnits("12", "USD")).toBe(1200n);
    expect(parseMinorUnits("0.05", "USD")).toBe(5n);
  });

  it("rejects fractional IDR", () => {
    expect(() => parseMinorUnits("12.5", "IDR")).toThrowError(MoneyError);
    try {
      parseMinorUnits("12.5", "IDR");
    } catch (e) {
      expect((e as MoneyError).code).toBe("PRECISION");
    }
  });

  it("rejects excess USD precision", () => {
    expect(() => parseMinorUnits("12.505", "USD")).toThrowError(
      /at most 2 decimal/,
    );
  });

  it.each(["", "  ", "-5", "+5", "1e3", "1,000", "1.000,5", "abc", "1.2.3", ".5", "5."])(
    "rejects invalid input %j",
    (input) => {
      expect(() => parseMinorUnits(input, "USD")).toThrowError(MoneyError);
    },
  );

  it("rejects amounts beyond the safe cap", () => {
    expect(() => parseMinorUnits("9000000000000001", "IDR")).toThrowError(
      /maximum/,
    );
    expect(parseMinorUnits("9000000000000000", "IDR")).toBe(MAX_MINOR);
  });

  it("trims surrounding whitespace", () => {
    expect(parseMinorUnits("  250  ", "IDR")).toBe(250n);
  });
});

describe("formatMoney (PRD AC-17)", () => {
  it("formats IDR in id-ID", () => {
    expect(formatMoney(1500000n, "IDR", "id-ID")).toBe("Rp\u00A01.500.000");
    expect(formatMoney(250000n, "IDR", "id-ID")).toBe("Rp\u00A0250.000");
    expect(formatMoney(50000n, "IDR", "id-ID")).toBe("Rp\u00A050.000");
    expect(formatMoney(0n, "IDR", "id-ID")).toBe("Rp\u00A00");
  });

  it("formats USD in en-US", () => {
    expect(formatMoney(150000n, "USD", "en-US")).toBe("$1,500.00");
    expect(formatMoney(25000n, "USD", "en-US")).toBe("$250.00");
    expect(formatMoney(5000n, "USD", "en-US")).toBe("$50.00");
  });

  it("keeps formatting locale independent of currency", () => {
    expect(formatMoney(150000n, "USD", "id-ID")).toBe("US$1.500,00");
  });

  it("formats negative amounts with a minus", () => {
    expect(formatMoney(-12500n, "IDR", "id-ID")).toBe("-Rp\u00A012.500");
  });
});

describe("money arithmetic", () => {
  const idr = (minor: bigint) => ({ minor, currency: "IDR" as const });

  it("adds and subtracts same-currency money", () => {
    expect(addMoney(idr(100000n), idr(50000n)).minor).toBe(150000n);
    expect(subMoney(idr(100000n), idr(150000n)).minor).toBe(-50000n);
  });

  it("refuses to combine different currencies (PRD §15.9)", () => {
    expect(() =>
      addMoney(idr(100n), { minor: 100n, currency: "USD" }),
    ).toThrowError(/without conversion/);
    expect(() =>
      subMoney(idr(100n), { minor: 100n, currency: "USD" }),
    ).toThrowError(MoneyError);
    expect(() =>
      sumMoney([idr(100n), { minor: 100n, currency: "USD" }], "IDR"),
    ).toThrowError(MoneyError);
  });

  it("negates for refunds and withdrawals", () => {
    expect(negate(idr(50000n)).minor).toBe(-50000n);
    expect(negate(negate(idr(50000n))).minor).toBe(50000n);
  });

  it("sums ledgers including negative entries", () => {
    expect(sumMoney([idr(200000n), idr(-50000n), idr(200000n)], "IDR").minor).toBe(
      350000n,
    );
    expect(sumMoney([], "IDR")).toEqual(zeroMoney("IDR"));
  });

  it("compares amounts", () => {
    expect(compareMoney(idr(1n), idr(2n))).toBe(-1);
    expect(compareMoney(idr(2n), idr(2n))).toBe(0);
    expect(compareMoney(idr(3n), idr(2n))).toBe(1);
  });
});

describe("divideFloor (daily limit rounding, PRD §15.8)", () => {
  it("truncates toward zero", () => {
    expect(divideFloor(550000n, 11n)).toBe(50000n);
    expect(divideFloor(550001n, 11n)).toBe(50000n);
    expect(divideFloor(-5n, 2n)).toBe(-2n);
    expect(divideFloor(0n, 7n)).toBe(0n);
  });

  it("rejects non-positive divisors", () => {
    expect(() => divideFloor(100n, 0n)).toThrowError(MoneyError);
    expect(() => divideFloor(100n, -1n)).toThrowError(MoneyError);
  });
});
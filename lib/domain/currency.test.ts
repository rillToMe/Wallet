import { describe, expect, it } from "vitest";
import {
  aggregateToBase,
  convertMinor,
  parseRateScaled,
  RATE_SCALE,
  type StoredRate,
} from "./currency";

const rate = (from: string, to: string, scaled: bigint, d = 1): StoredRate => ({
  fromCurrency: from,
  toCurrency: to,
  rateScaled: scaled,
  asOfDate: new Date(Date.UTC(2026, 10, d)),
});

describe("parseRateScaled", () => {
  it("scales decimal rates to 10^10", () => {
    expect(parseRateScaled("16000")).toBe(16000n * RATE_SCALE);
    expect(parseRateScaled("0.0000625")).toBe(625000n);
    expect(parseRateScaled("1.5")).toBe(15000000000n);
  });

  it.each(["", "-1", "0", "abc", "1.00000000001", "1,5"])("rejects %j", (input) => {
    expect(() => parseRateScaled(input)).toThrow();
  });
});

describe("convertMinor (PRD §15.9, AC-14)", () => {
  const rates = [rate("USD", "IDR", 16000n * RATE_SCALE)];

  it("returns the amount unchanged for same currency", () => {
    expect(convertMinor(12500n, "IDR", "IDR", [])).toBe(12500n);
  });

  it("converts with a direct rate", () => {
    expect(convertMinor(100n, "USD", "IDR", rates)).toBe(16000n);
  });

  it("derives the inverse rate", () => {
    expect(convertMinor(1600000n, "IDR", "USD", rates)).toBe(10000n);
  });

  it("uses the latest stored rate", () => {
    const newer = [rate("USD", "IDR", 17000n * RATE_SCALE, 20), ...rates];
    expect(convertMinor(100n, "USD", "IDR", newer)).toBe(17000n);
  });

  it("returns null when no rate exists - never invents one", () => {
    expect(convertMinor(100n, "USD", "IDR", [])).toBeNull();
  });

  it("truncates toward zero at minor precision", () => {
    const odd = [rate("USD", "IDR", 16000n * RATE_SCALE + 5n)];
    expect(convertMinor(3n, "USD", "IDR", odd)).toBe(480n);
    expect(convertMinor(-3n, "USD", "IDR", odd)).toBe(-480n);
  });
});

describe("aggregateToBase (FR-CUR-002)", () => {
  it("sums same-currency amounts", () => {
    const result = aggregateToBase(
      [
        { currency: "IDR", minor: 100000n },
        { currency: "IDR", minor: 50000n },
      ],
      "IDR",
      [],
    );
    expect(result.total).toBe(150000n);
    expect(result.byCurrency.get("IDR")).toBe(150000n);
  });

  it("converts mixed currencies when rates exist", () => {
    const result = aggregateToBase(
      [
        { currency: "IDR", minor: 1000000n },
        { currency: "USD", minor: 100n },
      ],
      "IDR",
      [rate("USD", "IDR", 16000n * RATE_SCALE)],
    );
    expect(result.total).toBe(1016000n);
  });

  it("returns null total with per-currency subtotals when a rate is missing (AC-14)", () => {
    const result = aggregateToBase(
      [
        { currency: "IDR", minor: 1000000n },
        { currency: "USD", minor: 100n },
      ],
      "IDR",
      [],
    );
    expect(result.total).toBeNull();
    expect(result.byCurrency.get("IDR")).toBe(1000000n);
    expect(result.byCurrency.get("USD")).toBe(100n);
  });
});

/**
 * Multi-currency conversion — PRD §15.9.
 * Rates are stored decimals scaled by 10^10 (bigint). Missing rate → null;
 * a rate is never invented. Conversion truncates toward zero at minor precision.
 */

import { CURRENCIES, isCurrency } from "./money";

export const RATE_SCALE = 10n ** 10n;

export interface StoredRate {
  fromCurrency: string;
  toCurrency: string;
  rateScaled: bigint;
  asOfDate: Date;
}

/** Parse a positive decimal string (≤10 fraction digits) into a scaled rate. */
export function parseRateScaled(input: string): bigint {
  const trimmed = input.trim();
  if (!/^\d+(\.\d{1,10})?$/.test(trimmed)) {
    throw new Error(`Invalid exchange rate: "${input}"`);
  }
  const [whole, fraction = ""] = trimmed.split(".");
  const scaled = BigInt(whole) * RATE_SCALE + BigInt(fraction.padEnd(10, "0"));
  if (scaled <= 0n) {
    throw new Error("Exchange rate must be positive");
  }
  return scaled;
}

function latestRate(
  rates: readonly StoredRate[],
  from: string,
  to: string,
): StoredRate | null {
  let best: StoredRate | null = null;
  for (const rate of rates) {
    if (rate.fromCurrency === from && rate.toCurrency === to) {
      if (best === null || rate.asOfDate.getTime() > best.asOfDate.getTime()) {
        best = rate;
      }
    }
  }
  return best;
}

export function convertMinor(
  amountMinor: bigint,
  from: string,
  to: string,
  rates: readonly StoredRate[],
): bigint | null {
  if (!isCurrency(from) || !isCurrency(to)) throw new Error("Unsupported currency");
  if (from === to) return amountMinor;
  const sourceScale = 10n ** BigInt(CURRENCIES[from].exponent);
  const targetScale = 10n ** BigInt(CURRENCIES[to].exponent);
  const direct = latestRate(rates, from, to);
  if (direct) {
    return (amountMinor * direct.rateScaled * targetScale) / (RATE_SCALE * sourceScale);
  }
  const inverse = latestRate(rates, to, from);
  if (inverse) {
    return (amountMinor * RATE_SCALE * targetScale) / (inverse.rateScaled * sourceScale);
  }
  return null;
}

export interface CurrencyAmount {
  currency: string;
  minor: bigint;
}

/**
 * Aggregate amounts into a base currency. Returns null when any required
 * rate is missing — callers must then show per-currency subtotals, never a
 * partial or invented total (PRD FR-CUR-002).
 */
export function aggregateToBase(
  amounts: readonly CurrencyAmount[],
  baseCurrency: string,
  rates: readonly StoredRate[],
): { total: bigint | null; byCurrency: Map<string, bigint> } {
  const byCurrency = new Map<string, bigint>();
  for (const amount of amounts) {
    byCurrency.set(
      amount.currency,
      (byCurrency.get(amount.currency) ?? 0n) + amount.minor,
    );
  }
  let total: bigint | null = 0n;
  for (const [currency, minor] of byCurrency) {
    const converted = convertMinor(minor, currency, baseCurrency, rates);
    if (converted === null) {
      total = null;
      break;
    }
    total += converted;
  }
  return { total, byCurrency };
}

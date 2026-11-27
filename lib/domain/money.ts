/**
 * Money domain module — normative rules: PRD.md §15.1.
 * Integer minor units only; no floating-point arithmetic.
 * Number conversion happens exclusively in formatMoney/toMajorNumber (display boundary).
 */

export const CURRENCIES = {
  IDR: { exponent: 0 },
  USD: { exponent: 2 },
} as const;

export type Currency = keyof typeof CURRENCIES;

export interface Money {
  minor: bigint;
  currency: Currency;
}

export const MAX_MINOR = 9_000_000_000_000_000n;

export type MoneyErrorCode =
  | "INVALID_INPUT"
  | "PRECISION"
  | "OUT_OF_RANGE"
  | "CURRENCY_MISMATCH"
  | "DIVISION_BY_ZERO";

export class MoneyError extends Error {
  readonly code: MoneyErrorCode;

  constructor(code: MoneyErrorCode, message: string) {
    super(message);
    this.name = "MoneyError";
    this.code = code;
  }
}

export function isCurrency(value: string): value is Currency {
  return value in CURRENCIES;
}

export function currencyExponent(currency: Currency): number {
  return CURRENCIES[currency].exponent;
}

/**
 * Parse an unsigned decimal string ("12500", "12.50") into minor units.
 * '.' is the only accepted decimal separator; locale grouping must be
 * normalized by the input layer before calling. Sign is applied by the
 * caller (e.g. refunds) via negate — never parsed here.
 */
export function parseMinorUnits(input: string, currency: Currency): bigint {
  const trimmed = input.trim();
  if (!/^\d+(\.\d+)?$/.test(trimmed)) {
    throw new MoneyError("INVALID_INPUT", `Invalid money input: "${input}"`);
  }
  const [whole, fraction = ""] = trimmed.split(".");
  const exponent = currencyExponent(currency);
  if (fraction.length > exponent) {
    throw new MoneyError(
      "PRECISION",
      `${currency} accepts at most ${exponent} decimal place(s)`,
    );
  }
  const paddedFraction = fraction.padEnd(exponent, "0");
  const minor =
    BigInt(whole) * 10n ** BigInt(exponent) +
    (exponent > 0 ? BigInt(paddedFraction) : 0n);
  if (minor > MAX_MINOR) {
    throw new MoneyError("OUT_OF_RANGE", "Amount exceeds the supported maximum");
  }
  return minor;
}

export function zeroMoney(currency: Currency): Money {
  return { minor: 0n, currency };
}

export function moneyInputValue(minor: bigint, currency: string): string {
  if (!isCurrency(currency)) throw new MoneyError("INVALID_INPUT", "Unsupported currency");
  const scale = 10n ** BigInt(currencyExponent(currency));
  const absolute = minor < 0n ? -minor : minor;
  const value = currencyExponent(currency) === 0 ? absolute.toString() : `${absolute / scale}.${(absolute % scale).toString().padStart(currencyExponent(currency), "0")}`;
  return minor < 0n ? `-${value}` : value;
}

function assertSameCurrency(a: Currency, b: Currency): void {
  if (a !== b) {
    throw new MoneyError(
      "CURRENCY_MISMATCH",
      `Cannot combine ${a} with ${b} without conversion`,
    );
  }
}

export function addMoney(a: Money, b: Money): Money {
  assertSameCurrency(a.currency, b.currency);
  return { minor: a.minor + b.minor, currency: a.currency };
}

export function subMoney(a: Money, b: Money): Money {
  assertSameCurrency(a.currency, b.currency);
  return { minor: a.minor - b.minor, currency: a.currency };
}

export function negate(m: Money): Money {
  return { minor: -m.minor, currency: m.currency };
}

export function sumMoney(items: readonly Money[], currency: Currency): Money {
  let total = 0n;
  for (const item of items) {
    assertSameCurrency(item.currency, currency);
    total += item.minor;
  }
  return { minor: total, currency };
}

export function compareMoney(a: Money, b: Money): -1 | 0 | 1 {
  assertSameCurrency(a.currency, b.currency);
  return a.minor < b.minor ? -1 : a.minor > b.minor ? 1 : 0;
}

/** Integer division truncating toward zero; divisor must be positive. */
export function divideFloor(minor: bigint, divisor: bigint): bigint {
  if (divisor <= 0n) {
    throw new MoneyError("DIVISION_BY_ZERO", "Divisor must be positive");
  }
  return minor / divisor;
}

/** Display boundary only — never feed the result back into calculations. */
export function toMajorNumber(minor: bigint, currency: Currency): number {
  return Number(minor) / 10 ** currencyExponent(currency);
}

const formatterCache = new Map<string, Intl.NumberFormat>();

export function formatMoney(
  minor: bigint,
  currency: Currency,
  locale: string,
): string {
  const key = `${locale}|${currency}`;
  let formatter = formatterCache.get(key);
  if (!formatter) {
    const exponent = currencyExponent(currency);
    formatter = new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: exponent,
      maximumFractionDigits: exponent,
    });
    formatterCache.set(key, formatter);
  }
  return formatter.format(toMajorNumber(minor, currency));
}

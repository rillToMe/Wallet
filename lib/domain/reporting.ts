import { aggregateToBase, type StoredRate } from "./currency";
import type { PeriodEntry } from "./period";

export interface ReportingEntry extends PeriodEntry {
  accountId: string;
  currency: string;
}

export function expenseTotal(entries: readonly ReportingEntry[], start: Date, end: Date, currency: string, rates: readonly StoredRate[], categoryId?: string | null) {
  return aggregateToBase(entries.filter((entry) => entry.type === "EXPENSE" && entry.transactionDate >= start && entry.transactionDate <= end && (!categoryId || entry.categoryId === categoryId)).map((entry) => ({ minor: entry.amountMinor, currency: entry.currency })), currency, rates).total;
}

export function reportingTotals(entries: readonly ReportingEntry[], start: Date, end: Date, currency: string, rates: readonly StoredRate[]) {
  const selected = entries.filter((entry) => entry.transactionDate >= start && entry.transactionDate <= end);
  const income = aggregateToBase(selected.filter((entry) => entry.type === "INCOME").map((entry) => ({ minor: entry.amountMinor, currency: entry.currency })), currency, rates).total;
  const expenses = expenseTotal(selected, start, end, currency, rates);
  return { income, expenses, net: income === null || expenses === null ? null : income - expenses };
}

export function percentOf(value: bigint, total: bigint): number {
  return total > 0n ? Number(value * 10000n / total) / 100 : 0;
}

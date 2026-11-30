/**
 * Period aggregates - PRD §15.5.
 * Transfers are excluded everywhere; refunds (negative expenses) reduce totals.
 * Dates are calendar days (UTC midnight); range is inclusive on both ends.
 */

import type { LedgerTransactionType } from "./balances";

export interface PeriodEntry {
  type: LedgerTransactionType;
  amountMinor: bigint;
  categoryId: string | null;
  transactionDate: Date;
}

export interface PeriodTotals {
  income: bigint;
  expenses: bigint;
  net: bigint;
}

function inRange(date: Date, start: Date, end: Date): boolean {
  const t = date.getTime();
  return t >= start.getTime() && t <= end.getTime();
}

export function periodTotals(
  entries: readonly PeriodEntry[],
  start: Date,
  end: Date,
): PeriodTotals {
  let income = 0n;
  let expenses = 0n;
  for (const entry of entries) {
    if (entry.type === "TRANSFER" || !inRange(entry.transactionDate, start, end)) {
      continue;
    }
    if (entry.type === "INCOME") income += entry.amountMinor;
    else expenses += entry.amountMinor;
  }
  return { income, expenses, net: income - expenses };
}

export function categoryTotals(
  entries: readonly PeriodEntry[],
  start: Date,
  end: Date,
): Map<string | null, bigint> {
  const totals = new Map<string | null, bigint>();
  for (const entry of entries) {
    if (entry.type !== "EXPENSE" || !inRange(entry.transactionDate, start, end)) {
      continue;
    }
    totals.set(
      entry.categoryId,
      (totals.get(entry.categoryId) ?? 0n) + entry.amountMinor,
    );
  }
  return totals;
}

import { describe, expect, it } from "vitest";
import { accountBalance, accountBalances, type LedgerEntry } from "./balances";
import { periodTotals, categoryTotals, type PeriodEntry } from "./period";

const entry = (partial: Partial<LedgerEntry> & Pick<LedgerEntry, "type" | "amountMinor" | "accountId">): LedgerEntry => ({
  toAccountId: null,
  toAmountMinor: null,
  ...partial,
});

describe("accountBalance (PRD §15.2, AC-02)", () => {
  it("derives balance from the ledger", () => {
    const entries: LedgerEntry[] = [
      entry({ type: "INCOME", amountMinor: 50000n, accountId: "a" }),
      entry({ type: "EXPENSE", amountMinor: 20000n, accountId: "a" }),
      entry({ type: "TRANSFER", amountMinor: 10000n, accountId: "a", toAccountId: "b" }),
      entry({ type: "TRANSFER", amountMinor: 5000n, accountId: "c", toAccountId: "a" }),
    ];
    expect(accountBalance(100000n, entries, "a")).toBe(125000n);
  });

  it("reflects edits and deletes automatically (derived, no cache)", () => {
    const before: LedgerEntry[] = [entry({ type: "EXPENSE", amountMinor: 20000n, accountId: "a" })];
    const after: LedgerEntry[] = [entry({ type: "EXPENSE", amountMinor: 30000n, accountId: "a" })];
    expect(accountBalance(100000n, before, "a")).toBe(80000n);
    expect(accountBalance(100000n, after, "a")).toBe(70000n);
    expect(accountBalance(100000n, [], "a")).toBe(100000n);
  });

  it("adds refund money back (negative expense)", () => {
    const entries: LedgerEntry[] = [
      entry({ type: "EXPENSE", amountMinor: 50000n, accountId: "a" }),
      entry({ type: "EXPENSE", amountMinor: -20000n, accountId: "a" }),
    ];
    expect(accountBalance(100000n, entries, "a")).toBe(70000n);
  });

  it("allows negative balances without clamping", () => {
    const entries: LedgerEntry[] = [entry({ type: "EXPENSE", amountMinor: 150000n, accountId: "a" })];
    expect(accountBalance(100000n, entries, "a")).toBe(-50000n);
  });

  it("keeps net worth unchanged across a transfer (AC-03)", () => {
    const accounts = [
      { id: "a", initialBalanceMinor: 100000n },
      { id: "b", initialBalanceMinor: 0n },
    ];
    const entries: LedgerEntry[] = [
      entry({ type: "TRANSFER", amountMinor: 100000n, accountId: "a", toAccountId: "b" }),
    ];
    const balances = accountBalances(accounts, entries);
    expect(balances.get("a")).toBe(0n);
    expect(balances.get("b")).toBe(100000n);
    expect([...balances.values()].reduce((s, v) => s + v, 0n)).toBe(100000n);
  });

  it("uses destination amount for cross-currency transfers", () => {
    const entries: LedgerEntry[] = [
      entry({ type: "TRANSFER", amountMinor: 100000n, accountId: "a", toAccountId: "b", toAmountMinor: 6n }),
    ];
    expect(accountBalance(100000n, entries, "a")).toBe(0n);
    expect(accountBalance(0n, entries, "b")).toBe(6n);
  });
});

const day = (d: number) => new Date(Date.UTC(2026, 10, d));
const pEntry = (partial: Partial<PeriodEntry> & Pick<PeriodEntry, "type" | "amountMinor">): PeriodEntry => ({
  categoryId: null,
  transactionDate: day(10),
  ...partial,
});

describe("periodTotals (PRD §15.5)", () => {
  it("excludes transfers from income and expenses (AC-03)", () => {
    const entries: PeriodEntry[] = [
      pEntry({ type: "INCOME", amountMinor: 500000n }),
      pEntry({ type: "EXPENSE", amountMinor: 200000n }),
      pEntry({ type: "TRANSFER", amountMinor: 100000n }),
    ];
    const totals = periodTotals(entries, day(1), day(30));
    expect(totals.income).toBe(500000n);
    expect(totals.expenses).toBe(200000n);
    expect(totals.net).toBe(300000n);
  });

  it("nets refunds against expenses", () => {
    const entries: PeriodEntry[] = [
      pEntry({ type: "EXPENSE", amountMinor: 200000n }),
      pEntry({ type: "EXPENSE", amountMinor: -50000n }),
    ];
    expect(periodTotals(entries, day(1), day(30)).expenses).toBe(150000n);
  });

  it("ignores entries outside the inclusive range", () => {
    const entries: PeriodEntry[] = [
      pEntry({ type: "EXPENSE", amountMinor: 100n, transactionDate: day(1) }),
      pEntry({ type: "EXPENSE", amountMinor: 200n, transactionDate: day(30) }),
      pEntry({ type: "EXPENSE", amountMinor: 400n, transactionDate: new Date(Date.UTC(2026, 9, 31)) }),
      pEntry({ type: "EXPENSE", amountMinor: 800n, transactionDate: new Date(Date.UTC(2026, 11, 1)) }),
    ];
    expect(periodTotals(entries, day(1), day(30)).expenses).toBe(300n);
  });
});

describe("categoryTotals (PRD §15.5–15.6)", () => {
  it("groups expenses incl. uncategorized, excludes transfers and income", () => {
    const entries: PeriodEntry[] = [
      pEntry({ type: "EXPENSE", amountMinor: 200000n, categoryId: "food" }),
      pEntry({ type: "EXPENSE", amountMinor: 200000n, categoryId: "food" }),
      pEntry({ type: "EXPENSE", amountMinor: -50000n, categoryId: "food" }),
      pEntry({ type: "EXPENSE", amountMinor: 90000n, categoryId: null }),
      pEntry({ type: "TRANSFER", amountMinor: 100000n, categoryId: null }),
      pEntry({ type: "INCOME", amountMinor: 500000n, categoryId: "salary" }),
    ];
    const totals = categoryTotals(entries, day(1), day(30));
    expect(totals.get("food")).toBe(350000n);
    expect(totals.get(null)).toBe(90000n);
    expect(totals.has("salary")).toBe(false);
  });
});
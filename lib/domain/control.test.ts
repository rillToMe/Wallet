import { describe, expect, it } from "vitest";
import { budgetProgress } from "./budgets";
import { goalEntryAmount, goalProgress } from "./goals";
import { calculatePkl, type PklInput } from "./pkl";
import { expenseTotal, reportingTotals } from "./reporting";
import { parseRateScaled } from "./currency";

const today = new Date("2026-11-15T00:00:00Z");
const input: PklInput = { today, nextIncomeDate: new Date("2026-11-26T00:00:00Z"), totalBalance: 1000000n, reservedFunds: 200000n, emergencyFund: 100000n, upcomingBills: 150000n, spentToday: 20000n, firstTransaction: null, last7Expenses: 0n, last30Expenses: 0n, userBaseline: null };

describe("budget domain", () => {
  it.each([[74n, "on-track"], [75n, "warning"], [90n, "high"], [100n, "over"]])("pins threshold %s", (spent, status) => expect(budgetProgress(100n, spent).status).toBe(status));
  it("preserves negative remaining and unavailable conversion", () => {
    expect(budgetProgress(100n, 120n)).toMatchObject({ remaining: -20n, fill: 100 });
    expect(budgetProgress(100n, null).status).toBe("unavailable");
  });
  it("nets refunds, excludes transfers and dates outside the period", () => {
    const entries = [{ type: "EXPENSE" as const, amountMinor: 200000n, categoryId: "food", accountId: "a", currency: "IDR", transactionDate: today }, { type: "EXPENSE" as const, amountMinor: -50000n, categoryId: "food", accountId: "a", currency: "IDR", transactionDate: today }, { type: "TRANSFER" as const, amountMinor: 900000n, categoryId: null, accountId: "a", currency: "IDR", transactionDate: today }];
    expect(expenseTotal(entries, today, today, "IDR", [], "food")).toBe(150000n);
    expect(expenseTotal(entries, new Date("2026-12-01"), new Date("2026-12-31"), "IDR", [])).toBe(0n);
    expect(reportingTotals([...entries, { ...entries[0], currency: "USD", amountMinor: 100n }], today, today, "IDR", []).expenses).toBeNull();
    expect(reportingTotals([{ ...entries[0], currency: "USD", amountMinor: 100n }], today, today, "IDR", [{ fromCurrency: "USD", toCurrency: "IDR", rateScaled: parseRateScaled("16000"), asOfDate: today }]).expenses).toBe(16000n);
  });
});

describe("goal allocations", () => {
  it("derives progress from signed entries", () => expect(goalProgress(100n, [{ amountMinor: 80n }, { amountMinor: -10n }])).toMatchObject({ current: 70n, progress: 70, canComplete: false }));
  it("rejects overdrawing and zero contributions", () => {
    expect(() => goalEntryAmount(10n, 11n, "WITHDRAWAL")).toThrow();
    expect(() => goalEntryAmount(10n, 0n, "CONTRIBUTION")).toThrow();
    expect(goalEntryAmount(10n, 10n, "WITHDRAWAL")).toBe(-10n);
  });
});

describe("PKL survival (AC-07/08/09)", () => {
  it("pins the PRD example", () => expect(calculatePkl(input)).toMatchObject({ available: 550000n, daysRemaining: 11, dailyLimit: 50000n, safeToSpendToday: 30000n, runway: null }));
  it("keeps the limit unset without a future income date", () => {
    expect(calculatePkl({ ...input, nextIncomeDate: null, userBaseline: 50000n })).toMatchObject({ dailyLimit: null, runway: 11n });
    expect(calculatePkl({ ...input, nextIncomeDate: new Date("2026-11-14") })).toMatchObject({ dailyLimit: null, incomeDateExpired: true });
    expect(calculatePkl({ ...input, nextIncomeDate: today }).daysRemaining).toBe(1);
  });
  it("handles negative available, missing rates, and zero baseline", () => {
    expect(calculatePkl({ ...input, totalBalance: 0n })).toMatchObject({ dailyLimit: 0n, status: "critical", overReserved: true });
    expect(calculatePkl({ ...input, totalBalance: null })).toMatchObject({ available: null, status: "unavailable" });
    expect(calculatePkl({ ...input, userBaseline: 0n }).runway).toBe("infinite");
  });
  it("uses seven full days and prioritizes risk over today's limit", () => {
    expect(calculatePkl({ ...input, firstTransaction: new Date("2026-11-08"), last7Expenses: 700000n, userBaseline: 1n })).toMatchObject({ baseline: 100000n, runway: 5n, status: "at-risk" });
    expect(calculatePkl({ ...input, spentToday: 60000n }).status).toBe("over-today");
  });
});

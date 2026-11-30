import { budgetProgress } from "@/lib/domain/budgets";
import { goalProgress } from "@/lib/domain/goals";
import { calculatePkl, type PklInput } from "@/lib/domain/pkl";

const input: PklInput = {
  today: new Date("2026-11-01T00:00:00.000Z"),
  nextIncomeDate: new Date("2026-11-15T00:00:00.000Z"),
  totalBalance: 1000000n,
  reservedFunds: 200000n,
  emergencyFund: 100000n,
  upcomingBills: 0n,
  spentToday: 20000n,
  firstTransaction: null,
  last7Expenses: null,
  last30Expenses: null,
  userBaseline: 40000n,
};

export const LANDING_DEMO = {
  currency: "IDR",
  locale: "id-ID",
  input,
  pkl: calculatePkl(input),
  wallets: [
    { name: "Bank", icon: "landmark", tone: "bg-accent", minor: 650000n },
    { name: "E-wallet", icon: "smartphone", tone: "bg-secondary", minor: 200000n },
    { name: "Cash", icon: "banknote", tone: "bg-primary", minor: 150000n },
  ],
  budget: { amount: 500000n, spent: 350000n, ...budgetProgress(500000n, 350000n) },
  goal: { target: 500000n, ...goalProgress(500000n, [{ amountMinor: 200000n }]) },
} as const;

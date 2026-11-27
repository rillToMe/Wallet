import { prisma } from "../db/prisma";
import { expenseTotal, reportingTotals, percentOf } from "../domain/reporting";
import { addDays, endOfMonth, startOfMonth } from "../domain/dates";
import { getFinanceSnapshot } from "./finance";
import { getBudgetPage } from "./budgets";
import { getGoals } from "./goals";
import { calendarDateSchema } from "../validation/schemas";
import { getPklData, type PklData } from "./pkl";
import { toTransactionDTO, type TransactionDTO } from "./dto";

export type PeriodPreset = "this-month" | "last-month" | "last-30d" | "custom";

export interface DashboardData {
  baseCurrency: string;
  locale: string;
  balanceTotal: string | null;
  balanceByCurrency: { currency: string; minor: string }[];
  income: string | null;
  expenses: string | null;
  net: string | null;
  periodLabel: string;
  categories: {
    id: string | null;
    name: string;
    icon: string;
    color: string;
    minor: string;
    share: number;
  }[];
  recent: TransactionDTO[];
  hasAccounts: boolean;
  hasTransactions: boolean;
  categoriesAvailable: boolean;
  budgets: Awaited<ReturnType<typeof getBudgetPage>>["budgets"];
  goals: Awaited<ReturnType<typeof getGoals>>;
  pkl: PklData;
}

function periodRange(preset: PeriodPreset, today: Date, range?: { from?: string; to?: string }): { start: Date; end: Date; label: string } {
  if (preset === "custom") {
    const from = calendarDateSchema.safeParse(range?.from);
    const to = calendarDateSchema.safeParse(range?.to);
    if (from.success && to.success && from.data <= to.data) return { start: from.data, end: to.data, label: `${range?.from} – ${range?.to}` };
  }
  if (preset === "last-month") {
    const prev = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 1, 1));
    return { start: startOfMonth(prev), end: endOfMonth(prev), label: "Last month" };
  }
  if (preset === "last-30d") {
    return { start: addDays(today, -29), end: today, label: "Last 30 days" };
  }
  return { start: startOfMonth(today), end: endOfMonth(today), label: "This month" };
}

export async function getDashboardData(
  userId: string,
  preset: PeriodPreset,
  range?: { from?: string; to?: string },
): Promise<DashboardData> {
  const snapshot = await getFinanceSnapshot(userId);
  const { user, today } = snapshot;
  const { start, end, label } = periodRange(preset, today, range);

  const [categories, recent, budgetData, goals] = await Promise.all([
    prisma.category.findMany({ where: { userId } }),
    prisma.transaction.findMany({
      where: { userId },
      orderBy: [{ transactionDate: "desc" }, { id: "desc" }],
      take: 5,
      include: { account: true, toAccount: true, category: true },
    }),
    getBudgetPage(userId, today.toISOString().slice(0, 7), snapshot),
    getGoals(userId),
  ]);

  const { total, byCurrency } = snapshot.balance;
  const totals = reportingTotals(snapshot.activeEntries, start, end, user.baseCurrency, snapshot.rates);
  const categoryIds = new Set(snapshot.activeEntries.filter((entry) => entry.type === "EXPENSE" && entry.transactionDate >= start && entry.transactionDate <= end).map((entry) => entry.categoryId));
  const catTotals = new Map([...categoryIds].map((id) => [id, expenseTotal(snapshot.activeEntries.filter((entry) => entry.categoryId === id), start, end, user.baseCurrency, snapshot.rates)]));
  const catById = new Map(categories.map((c) => [c.id, c]));

  const sorted: [string | null, bigint][] = [...catTotals.entries()].filter((entry): entry is [string | null, bigint] => entry[1] !== null)
    .filter(([, minor]) => minor > 0n)
    .sort((a, b) => (a[1] > b[1] ? -1 : 1));
  const top = sorted.slice(0, 6);
  const rest = sorted.slice(6);
  const restTotal = rest.reduce((s, [, v]) => s + v, 0n);
  const grandTotal = sorted.reduce((s, [, v]) => s + v, 0n);

  const breakdown = top.map(([id, minor]) => {
    const category = id ? catById.get(id) : undefined;
    return {
      id,
      name: category?.name ?? "Uncategorized",
      icon: category?.icon ?? "shapes",
      color: category?.color ?? "muted",
      minor: minor.toString(),
      share: percentOf(minor, grandTotal),
    };
  });
  if (restTotal > 0n) {
    breakdown.push({
      id: "__other",
      name: "Other",
      icon: "shapes",
      color: "muted",
      minor: restTotal.toString(),
      share: percentOf(restTotal, grandTotal),
    });
  }

  return {
    baseCurrency: user.baseCurrency,
    locale: user.locale,
    balanceTotal: total === null ? null : total.toString(),
    balanceByCurrency: [...byCurrency.entries()].map(([currency, minor]) => ({
      currency,
      minor: minor.toString(),
    })),
    income: totals.income?.toString() ?? null,
    expenses: totals.expenses?.toString() ?? null,
    net: totals.net?.toString() ?? null,
    periodLabel: label,
    categories: [...catTotals.values()].some((value) => value === null) ? [] : breakdown,
    categoriesAvailable: [...catTotals.values()].every((value) => value !== null),
    recent: recent.map(toTransactionDTO),
    hasAccounts: snapshot.activeAccounts.length > 0,
    hasTransactions: snapshot.transactions.length > 0,
    budgets: budgetData.budgets.filter((budget) => !budget.categoryId).concat(budgetData.budgets.filter((budget) => budget.categoryId).sort((a, b) => (b.utilization ?? -1) - (a.utilization ?? -1)).slice(0, 3)),
    goals: goals.filter((goal) => goal.status === "ACTIVE").slice(0, 3),
    pkl: await getPklData(userId, snapshot, goals),
  };
}

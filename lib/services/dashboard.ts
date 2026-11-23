import { prisma } from "../db/prisma";
import { accountBalances } from "../domain/balances";
import { categoryTotals, periodTotals } from "../domain/period";
import { aggregateToBase } from "../domain/currency";
import { addDays, endOfMonth, startOfMonth, todayInTimezone } from "../domain/dates";
import { listRates } from "./rates";
import { toTransactionDTO, type TransactionDTO } from "./dto";

export type PeriodPreset = "this-month" | "last-month" | "last-30d";

export interface DashboardData {
  baseCurrency: string;
  locale: string;
  balanceTotal: string | null;
  balanceByCurrency: { currency: string; minor: string }[];
  income: string;
  expenses: string;
  net: string;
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
}

function periodRange(preset: PeriodPreset, today: Date): { start: Date; end: Date; label: string } {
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
): Promise<DashboardData> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const today = todayInTimezone(user.timezone);
  const { start, end, label } = periodRange(preset, today);

  const [accounts, entries, categories, rates, recent, transactionCount] = await Promise.all([
    prisma.account.findMany({ where: { userId, archivedAt: null } }),
    prisma.transaction.findMany({
      where: { userId },
      select: {
        type: true,
        amountMinor: true,
        accountId: true,
        toAccountId: true,
        toAmountMinor: true,
        categoryId: true,
        transactionDate: true,
      },
    }),
    prisma.category.findMany({ where: { userId } }),
    listRates(userId),
    prisma.transaction.findMany({
      where: { userId },
      orderBy: [{ transactionDate: "desc" }, { id: "desc" }],
      take: 5,
      include: { account: true, toAccount: true, category: true },
    }),
    prisma.transaction.count({ where: { userId } }),
  ]);

  const balances = accountBalances(accounts, entries);
  const { total, byCurrency } = aggregateToBase(
    accounts.map((a) => ({
      currency: a.currency,
      minor: balances.get(a.id) ?? a.initialBalanceMinor,
    })),
    user.baseCurrency,
    rates,
  );

  const totals = periodTotals(entries, start, end);
  const catTotals = categoryTotals(entries, start, end);
  const catById = new Map(categories.map((c) => [c.id, c]));

  const sorted = [...catTotals.entries()]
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
      share: grandTotal > 0n ? Number((minor * 10000n) / grandTotal) / 100 : 0,
    };
  });
  if (restTotal > 0n) {
    breakdown.push({
      id: "__other",
      name: "Other",
      icon: "shapes",
      color: "muted",
      minor: restTotal.toString(),
      share: grandTotal > 0n ? Number((restTotal * 10000n) / grandTotal) / 100 : 0,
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
    income: totals.income.toString(),
    expenses: totals.expenses.toString(),
    net: totals.net.toString(),
    periodLabel: label,
    categories: breakdown,
    recent: recent.map(toTransactionDTO),
    hasAccounts: accounts.length > 0,
    hasTransactions: transactionCount > 0,
  };
}
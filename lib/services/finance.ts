import { prisma } from "../db/prisma";
import { accountBalances } from "../domain/balances";
import { aggregateToBase } from "../domain/currency";
import { todayInTimezone } from "../domain/dates";
import { listRates } from "./rates";

export async function getFinanceSnapshot(userId: string) {
  const [user, accounts, transactions, rates] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId } }),
    prisma.account.findMany({ where: { userId } }),
    prisma.transaction.findMany({ where: { userId }, orderBy: { transactionDate: "asc" } }),
    listRates(userId),
  ]);
  const activeAccounts = accounts.filter((account) => !account.archivedAt);
  const activeIds = new Set(activeAccounts.map((account) => account.id));
  const activeEntries = transactions.filter((entry) => activeIds.has(entry.accountId));
  const balances = accountBalances(activeAccounts, transactions);
  const balance = aggregateToBase(activeAccounts.map((account) => ({ currency: account.currency, minor: balances.get(account.id) ?? account.initialBalanceMinor })), user.baseCurrency, rates);
  return { user, accounts, activeAccounts, transactions, activeEntries, rates, balance, today: todayInTimezone(user.timezone) };
}

export type FinanceSnapshot = Awaited<ReturnType<typeof getFinanceSnapshot>>;

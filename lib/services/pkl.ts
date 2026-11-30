import { aggregateToBase, convertMinor } from "../domain/currency";
import { addDays } from "../domain/dates";
import { calculatePkl } from "../domain/pkl";
import { expenseTotal } from "../domain/reporting";
import { getFinanceSnapshot, type FinanceSnapshot } from "./finance";
import { getGoals, type GoalView } from "./goals";

export async function getPklData(userId: string, existingSnapshot?: FinanceSnapshot, existingGoals?: GoalView[]) {
  const [snapshot, goals] = await Promise.all([existingSnapshot ?? getFinanceSnapshot(userId), existingGoals ?? getGoals(userId)]);
  const { user, rates, today, activeEntries } = snapshot;
  const reservedFunds = aggregateToBase(goals.filter((goal) => goal.status === "ACTIVE").map((goal) => ({ minor: BigInt(goal.current), currency: goal.currency })), user.baseCurrency, rates).total;
  const emergencyFund = user.emergencyFundMinor === 0n ? 0n : convertMinor(user.emergencyFundMinor, user.pklCurrency, user.baseCurrency, rates);
  const userBaseline = user.dailyBaselineMinor === null ? null : user.dailyBaselineMinor === 0n ? 0n : convertMinor(user.dailyBaselineMinor, user.pklCurrency, user.baseCurrency, rates);
  const spentToday = expenseTotal(activeEntries, today, today, user.baseCurrency, rates);
  const last7Expenses = expenseTotal(activeEntries, addDays(today, -7), addDays(today, -1), user.baseCurrency, rates);
  const last30Expenses = expenseTotal(activeEntries, addDays(today, -30), addDays(today, -1), user.baseCurrency, rates);
  const result = calculatePkl({ today, nextIncomeDate: user.nextIncomeDate, totalBalance: snapshot.balance.total, reservedFunds, emergencyFund, upcomingBills: 0n, spentToday, firstTransaction: snapshot.transactions[0]?.transactionDate ?? null, last7Expenses, last30Expenses, userBaseline });
  return {
    currency: user.baseCurrency, locale: user.locale, survivalMode: user.survivalMode, today: today.toISOString().slice(0, 10), nextIncomeDate: user.nextIncomeDate?.toISOString().slice(0, 10) ?? null,
    totalBalance: snapshot.balance.total?.toString() ?? null, reservedFunds: reservedFunds?.toString() ?? null, emergencyFund: emergencyFund?.toString() ?? null, upcomingBills: "0", spentToday: spentToday?.toString() ?? null,
    available: result.available?.toString() ?? null, dailyLimit: result.dailyLimit?.toString() ?? null, safeToSpendToday: result.safeToSpendToday?.toString() ?? null,
    daysRemaining: result.daysRemaining, baseline: result.baseline?.toString() ?? null, baselineSource: result.baselineSource, runway: typeof result.runway === "bigint" ? result.runway.toString() : result.runway,
    projectedDepletionDate: result.projectedDepletionDate, status: result.status, incomeDateExpired: result.incomeDateExpired, overReserved: result.overReserved,
    accountBalances: snapshot.activeAccounts.map((account) => ({ id: account.id, name: account.name, currency: account.currency })),
  };
}

export type PklData = Awaited<ReturnType<typeof getPklData>>;

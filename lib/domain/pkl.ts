import { addDays, daysBetween } from "./dates";

export interface PklInput {
  today: Date;
  nextIncomeDate: Date | null;
  totalBalance: bigint | null;
  reservedFunds: bigint | null;
  emergencyFund: bigint | null;
  upcomingBills: bigint | null;
  spentToday: bigint | null;
  firstTransaction: Date | null;
  last7Expenses: bigint | null;
  last30Expenses: bigint | null;
  userBaseline: bigint | null;
}

export function calculatePkl(input: PklInput) {
  const { today, nextIncomeDate, totalBalance, reservedFunds, emergencyFund, upcomingBills, spentToday } = input;
  const daysRemaining = nextIncomeDate && nextIncomeDate >= today ? Math.max(1, daysBetween(today, nextIncomeDate)) : null;
  const historyDays = input.firstTransaction ? daysBetween(input.firstTransaction, today) : 0;
  const source = historyDays >= 7 ? "7-day average" : historyDays >= 30 ? "30-day average" : input.userBaseline !== null ? "Your daily baseline" : null;
  const rawBaseline = historyDays >= 7 ? input.last7Expenses === null ? null : input.last7Expenses / 7n : historyDays >= 30 ? input.last30Expenses === null ? null : input.last30Expenses / 30n : input.userBaseline;
  const baseline = rawBaseline === null ? null : rawBaseline > 0n ? rawBaseline : 0n;
  const available = totalBalance === null || reservedFunds === null || emergencyFund === null || upcomingBills === null ? null : totalBalance - reservedFunds - emergencyFund - upcomingBills;
  const positiveAvailable = available !== null && available > 0n ? available : 0n;
  const dailyLimit = available !== null && daysRemaining !== null ? positiveAvailable / BigInt(daysRemaining) : null;
  const allowance = dailyLimit !== null && spentToday !== null ? dailyLimit - spentToday : null;
  const safeToSpendToday = allowance === null ? null : allowance > 0n ? allowance : 0n;
  const runway = available === null || baseline === null ? null : baseline === 0n ? "infinite" as const : positiveAvailable / baseline;
  const projectedDepletionDate = typeof runway === "bigint" && runway <= 3652058n ? addDays(today, Number(runway)).toISOString().slice(0, 10) : null;
  const status = available === null ? "unavailable" : available <= 0n ? "critical" : daysRemaining !== null && typeof runway === "bigint" && runway < BigInt(daysRemaining) ? "at-risk" : dailyLimit !== null && spentToday !== null && spentToday > dailyLimit ? "over-today" : "on-track";
  return { available, daysRemaining, dailyLimit, safeToSpendToday, baseline, baselineSource: source, runway, projectedDepletionDate, status, incomeDateExpired: nextIncomeDate !== null && nextIncomeDate < today, overReserved: totalBalance !== null && reservedFunds !== null && reservedFunds > totalBalance };
}

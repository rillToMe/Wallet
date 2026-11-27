import { prisma } from "../db/prisma";
import { budgetProgress } from "../domain/budgets";
import { expenseTotal } from "../domain/reporting";
import { endOfMonth } from "../domain/dates";
import { isCurrency, parseMinorUnits } from "../domain/money";
import { budgetSchema } from "../validation/schemas";
import { getFinanceSnapshot, type FinanceSnapshot } from "./finance";
import { ServiceError } from "./errors";
import type { z } from "zod";

export async function saveBudget(userId: string, input: z.infer<typeof budgetSchema>, id?: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const existing = id ? await prisma.budget.findFirst({ where: { id, userId } }) : null;
  if (id && !existing) throw new ServiceError("NOT_FOUND", "Budget not found");
  const currency = existing?.currency ?? user.baseCurrency;
  if (!isCurrency(currency)) throw new ServiceError("VALIDATION", "Unsupported currency");
  const amountMinor = parseMinorUnits(input.amount, currency);
  if (amountMinor <= 0n) throw new ServiceError("VALIDATION", "Budget must be greater than zero");
  if (input.categoryId) {
    const category = await prisma.category.findFirst({ where: { id: input.categoryId, userId, kind: "EXPENSE", ...(existing?.categoryId === input.categoryId ? {} : { archivedAt: null }) } });
    if (!category) throw new ServiceError("VALIDATION", "Choose an active expense category");
  }
  const anchorDate = new Date(`${input.month}-01T00:00:00Z`);
  const data = { categoryId: input.categoryId, periodType: "MONTHLY" as const, anchorDate, endDate: endOfMonth(anchorDate), amountMinor, currency };
  return existing ? prisma.budget.update({ where: { id: existing.id, userId }, data }) : prisma.budget.create({ data: { ...data, userId } });
}

export async function deleteBudget(userId: string, id: string) {
  const result = await prisma.budget.deleteMany({ where: { id, userId } });
  if (!result.count) throw new ServiceError("NOT_FOUND", "Budget not found");
}

export async function getBudgetPage(userId: string, month?: string, existingSnapshot?: FinanceSnapshot) {
  const snapshot = existingSnapshot ?? await getFinanceSnapshot(userId);
  const selectedMonth = budgetSchema.shape.month.parse(month ?? snapshot.today.toISOString().slice(0, 7));
  const [budgets, categories] = await Promise.all([
    prisma.budget.findMany({ where: { userId, periodType: "MONTHLY", anchorDate: new Date(`${selectedMonth}-01T00:00:00Z`) }, include: { category: true }, orderBy: { createdAt: "asc" } }),
    prisma.category.findMany({ where: { userId, kind: "EXPENSE", archivedAt: null }, orderBy: { name: "asc" } }),
  ]);
  const views = budgets.map((budget) => {
    const spent = expenseTotal(snapshot.activeEntries, budget.anchorDate, budget.endDate, budget.currency, snapshot.rates, budget.categoryId);
    const progress = budgetProgress(budget.amountMinor, spent);
    return { id: budget.id, name: budget.category?.name ?? "Overall monthly budget", categoryId: budget.categoryId, month: selectedMonth, amountMinor: budget.amountMinor.toString(), currency: budget.currency, spent: spent?.toString() ?? null, remaining: progress.remaining?.toString() ?? null, utilization: progress.utilization, fill: progress.fill, status: progress.status };
  });
  return { user: snapshot.user, month: selectedMonth, budgets: views, categories };
}

export type BudgetView = Awaited<ReturnType<typeof getBudgetPage>>["budgets"][number];

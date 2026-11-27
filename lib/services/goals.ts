import { serializableTransaction } from "../db/transaction";
import type { z } from "zod";
import { prisma } from "../db/prisma";
import { goalEntryAmount, goalProgress } from "../domain/goals";
import { isCurrency, parseMinorUnits } from "../domain/money";
import { addDays, todayInTimezone } from "../domain/dates";
import type { goalEntrySchema, goalSchema } from "../validation/schemas";
import { ServiceError } from "./errors";

export async function saveGoal(userId: string, input: z.infer<typeof goalSchema>, id?: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const existing = id ? await prisma.savingsGoal.findFirst({ where: { id, userId } }) : null;
  if (id && !existing) throw new ServiceError("NOT_FOUND", "Goal not found");
  const currency = existing?.currency ?? user.baseCurrency;
  if (!isCurrency(currency)) throw new ServiceError("VALIDATION", "Unsupported currency");
  const targetMinor = parseMinorUnits(input.target, currency);
  if (targetMinor <= 0n) throw new ServiceError("VALIDATION", "Target must be greater than zero");
  const data = { name: input.name, deadline: input.deadline, priority: input.priority, description: input.description, targetMinor, currency };
  return existing ? prisma.savingsGoal.update({ where: { id: existing.id, userId }, data }) : prisma.savingsGoal.create({ data: { ...data, userId } });
}

export async function addGoalEntry(userId: string, id: string, input: z.infer<typeof goalEntrySchema>) {
  return serializableTransaction(async (tx) => {
    const goal = await tx.savingsGoal.findFirst({ where: { id, userId }, include: { entries: true } });
    if (!goal) throw new ServiceError("NOT_FOUND", "Goal not found");
    if (goal.status !== "ACTIVE") throw new ServiceError("VALIDATION", "Reactivate this goal before adding entries");
    if (!isCurrency(goal.currency)) throw new ServiceError("VALIDATION", "Unsupported currency");
    const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    if (input.entryDate < new Date("2000-01-01") || input.entryDate > addDays(todayInTimezone(user.timezone), 366)) throw new ServiceError("VALIDATION", "Entry date is out of range");
    const current = goalProgress(goal.targetMinor, goal.entries).current;
    let amountMinor: bigint;
    try { amountMinor = goalEntryAmount(current, parseMinorUnits(input.amount, goal.currency), input.type); }
    catch (error) { throw new ServiceError("VALIDATION", error instanceof Error ? error.message : "Invalid allocation"); }
    return tx.goalEntry.create({ data: { goalId: goal.id, amountMinor, entryDate: input.entryDate, note: input.note } });
  });
}

export async function setGoalStatus(userId: string, id: string, status: "ACTIVE" | "COMPLETED" | "ARCHIVED") {
  return serializableTransaction(async (tx) => {
    const goal = await tx.savingsGoal.findFirst({ where: { id, userId }, include: { entries: true } });
    if (!goal) throw new ServiceError("NOT_FOUND", "Goal not found");
    if (status === "COMPLETED" && !goalProgress(goal.targetMinor, goal.entries).canComplete) throw new ServiceError("VALIDATION", "Reach the target before completing this goal");
    return tx.savingsGoal.update({ where: { id, userId }, data: { status } });
  });
}

export async function getGoals(userId: string) {
  const goals = await prisma.savingsGoal.findMany({ where: { userId }, include: { entries: { orderBy: [{ entryDate: "desc" }, { createdAt: "desc" }] } }, orderBy: [{ priority: "asc" }, { createdAt: "asc" }] });
  return goals.map((goal) => {
    const progress = goalProgress(goal.targetMinor, goal.entries);
    return { id: goal.id, name: goal.name, currency: goal.currency, targetMinor: goal.targetMinor.toString(), current: progress.current.toString(), progress: progress.progress, fill: progress.fill, canComplete: progress.canComplete, status: goal.status, description: goal.description, priority: goal.priority, deadline: goal.deadline?.toISOString().slice(0, 10) ?? null, entries: goal.entries.map((entry) => ({ id: entry.id, amountMinor: entry.amountMinor.toString(), entryDate: entry.entryDate.toISOString().slice(0, 10), note: entry.note })) };
  });
}

export type GoalView = Awaited<ReturnType<typeof getGoals>>[number];

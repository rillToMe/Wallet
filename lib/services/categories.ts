import { prisma } from "../db/prisma";
import type { CategoryKind } from "@prisma/client";
import { serializableTransaction } from "../db/transaction";
import { ServiceError } from "./errors";
import type { z } from "zod";
import type { createCategorySchema } from "../validation/schemas";
import { getTranslator, resolveLanguage, type MessageKey } from "../i18n";

// PRD §15.10 - default categories seeded per user on signup.
const DEFAULT_CATEGORIES: {
  name: MessageKey;
  kind: CategoryKind;
  icon: string;
  color: string;
}[] = [
  { name: "Food & Drinks", kind: "EXPENSE", icon: "utensils", color: "yellow" },
  { name: "Transportation", kind: "EXPENSE", icon: "bus", color: "blue" },
  { name: "Housing", kind: "EXPENSE", icon: "home", color: "pink" },
  { name: "Shopping", kind: "EXPENSE", icon: "shopping-bag", color: "pink" },
  { name: "Internet & Communication", kind: "EXPENSE", icon: "wifi", color: "blue" },
  { name: "Health", kind: "EXPENSE", icon: "heart-pulse", color: "green" },
  { name: "Education", kind: "EXPENSE", icon: "graduation-cap", color: "blue" },
  { name: "Entertainment", kind: "EXPENSE", icon: "clapperboard", color: "pink" },
  { name: "Personal Care", kind: "EXPENSE", icon: "sparkles", color: "green" },
  { name: "Bills", kind: "EXPENSE", icon: "receipt", color: "yellow" },
  { name: "Travel", kind: "EXPENSE", icon: "plane", color: "blue" },
  { name: "Other", kind: "EXPENSE", icon: "shapes", color: "muted" },
  { name: "Allowance", kind: "INCOME", icon: "hand-coins", color: "green" },
  { name: "Salary", kind: "INCOME", icon: "banknote", color: "green" },
  { name: "Freelance", kind: "INCOME", icon: "laptop", color: "blue" },
  { name: "Business", kind: "INCOME", icon: "store", color: "yellow" },
  { name: "Gift", kind: "INCOME", icon: "gift", color: "pink" },
  { name: "Other Income", kind: "INCOME", icon: "coins", color: "muted" },
];

export async function seedDefaultCategories(userId: string): Promise<void> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { language: true } });
  const t = getTranslator(resolveLanguage(user.language));
  await prisma.category.createMany({
    data: DEFAULT_CATEGORIES.map((c) => ({ ...c, name: t(c.name), userId, isDefault: true })),
  });
}

export async function saveCategory(userId: string, input: z.infer<typeof createCategorySchema>, id?: string) {
  if (!id) return prisma.category.create({ data: { ...input, userId } });
  const category = await prisma.category.findFirst({ where: { id, userId } });
  if (!category) throw new ServiceError("NOT_FOUND", "Category not found");
  if (category.kind !== input.kind) throw new ServiceError("VALIDATION", "Category kind cannot be changed. Create another category instead.");
  return prisma.category.update({ where: { id, userId }, data: input });
}

export async function archiveCategory(userId: string, id: string, archived: boolean) {
  const result = await prisma.category.updateMany({ where: { id, userId }, data: { archivedAt: archived ? new Date() : null } });
  if (!result.count) throw new ServiceError("NOT_FOUND", "Category not found");
}

export async function deleteCategory(userId: string, id: string, replacementId?: string) {
  return serializableTransaction(async (tx) => {
    const category = await tx.category.findFirst({ where: { id, userId } });
    if (!category) throw new ServiceError("NOT_FOUND", "Category not found");
    if (replacementId) {
      const replacement = await tx.category.findFirst({ where: { id: replacementId, userId, kind: category.kind, archivedAt: null } });
      if (!replacement || replacement.id === id) throw new ServiceError("VALIDATION", "Choose another active category of the same kind");
      const budgets = await tx.budget.findMany({ where: { userId, categoryId: { in: [id, replacementId] } } });
      const destinationPeriods = new Set(budgets.filter((budget) => budget.categoryId === replacementId).map((budget) => `${budget.periodType}:${budget.anchorDate.toISOString()}`));
      if (budgets.some((budget) => budget.categoryId === id && destinationPeriods.has(`${budget.periodType}:${budget.anchorDate.toISOString()}`))) throw new ServiceError("CONFLICT", "These categories have budgets for the same period. Resolve those budgets first, or archive the category.");
      await tx.budget.updateMany({ where: { userId, categoryId: id }, data: { categoryId: replacementId } });
      await tx.transaction.updateMany({ where: { userId, categoryId: id }, data: { categoryId: replacementId } });
      await tx.recurringRule.updateMany({ where: { userId, categoryId: id }, data: { categoryId: replacementId } });
      await tx.bill.updateMany({ where: { userId, categoryId: id }, data: { categoryId: replacementId } });
    }
    const counts = await Promise.all([tx.transaction.count({ where: { userId, categoryId: id } }), tx.budget.count({ where: { userId, categoryId: id } }), tx.recurringRule.count({ where: { userId, categoryId: id } }), tx.bill.count({ where: { userId, categoryId: id } })]);
    if (counts.some(Boolean)) throw new ServiceError("CONFLICT", "This category is in use. Archive it or choose a replacement.");
    await tx.category.delete({ where: { id, userId } });
  });
}

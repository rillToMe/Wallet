"use server";

import { z } from "zod";
import { budgetSchema } from "@/lib/validation/schemas";
import { mutate } from "@/lib/services/mutation";
import { deleteBudget, saveBudget } from "@/lib/services/budgets";

export async function saveBudgetAction(id: string | null, form: FormData) {
  return mutate(async (userId) => { await saveBudget(userId, budgetSchema.parse(Object.fromEntries(form)), id ?? undefined); return null; });
}

export async function deleteBudgetAction(id: string) {
  return mutate(async (userId) => { await deleteBudget(userId, z.string().min(1).parse(id)); return null; });
}

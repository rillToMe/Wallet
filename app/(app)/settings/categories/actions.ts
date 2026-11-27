"use server";

import { z } from "zod";
import { createCategorySchema } from "@/lib/validation/schemas";
import { mutate } from "@/lib/services/mutation";
import { archiveCategory, deleteCategory, saveCategory } from "@/lib/services/categories";

export async function saveCategoryAction(id: string | null, form: FormData) {
  return mutate(async (userId) => { await saveCategory(userId, createCategorySchema.parse(Object.fromEntries(form)), id ?? undefined); return null; });
}

export async function archiveCategoryAction(id: string, archived: boolean) {
  return mutate(async (userId) => { await archiveCategory(userId, z.string().min(1).parse(id), z.boolean().parse(archived)); return null; });
}

export async function deleteCategoryAction(id: string, form: FormData) {
  return mutate(async (userId) => { await deleteCategory(userId, z.string().min(1).parse(id), z.string().max(100).parse(form.get("replacementId") ?? "") || undefined); return null; });
}

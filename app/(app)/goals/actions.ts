"use server";

import { z } from "zod";
import { goalEntrySchema, goalSchema } from "@/lib/validation/schemas";
import { mutate } from "@/lib/services/mutation";
import { addGoalEntry, saveGoal, setGoalStatus } from "@/lib/services/goals";

export async function saveGoalAction(id: string | null, form: FormData) {
  return mutate(async (userId) => { await saveGoal(userId, goalSchema.parse(Object.fromEntries(form)), id ?? undefined); return null; });
}

export async function addGoalEntryAction(id: string, form: FormData) {
  return mutate(async (userId) => { await addGoalEntry(userId, z.string().min(1).parse(id), goalEntrySchema.parse(Object.fromEntries(form))); return null; });
}

export async function setGoalStatusAction(id: string, status: string) {
  return mutate(async (userId) => { await setGoalStatus(userId, z.string().min(1).parse(id), z.enum(["ACTIVE", "COMPLETED", "ARCHIVED"]).parse(status)); return null; });
}

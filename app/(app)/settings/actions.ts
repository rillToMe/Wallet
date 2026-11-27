"use server";

import { cookies } from "next/headers";
import { mutate } from "@/lib/services/mutation";
import { fxRateSchema, pklSettingsSchema, preferencesSchema } from "@/lib/validation/schemas";
import { deleteUserData, savePklSettings, savePreferences } from "@/lib/services/settings";
import { upsertRate } from "@/lib/services/rates";

export async function savePreferencesAction(form: FormData) {
  return mutate(async (userId) => { await savePreferences(userId, preferencesSchema.parse(Object.fromEntries(form))); return null; });
}

export async function savePklSettingsAction(form: FormData) {
  return mutate(async (userId) => { await savePklSettings(userId, pklSettingsSchema.parse(Object.fromEntries(form))); return null; });
}

export async function saveRateAction(form: FormData) {
  return mutate(async (userId) => { await upsertRate(userId, fxRateSchema.parse(Object.fromEntries(form))); return null; });
}

export async function deleteUserAction(form: FormData) {
  return mutate(async (userId) => {
    await deleteUserData(userId, String(form.get("confirmation") ?? ""));
    const store = await cookies();
    store.delete("better-auth.session_token");
    store.delete("__Secure-better-auth.session_token");
    return null;
  });
}

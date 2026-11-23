"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUserId } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { createAccountSchema } from "@/lib/validation/schemas";
import { createAccount } from "@/lib/services/accounts";
import { ServiceError } from "@/lib/services/errors";

const onboardingSchema = z.object({
  baseCurrency: z.enum(["IDR", "USD"]),
  timezone: z.string().min(1).max(64),
  account: createAccountSchema,
});

export async function completeOnboardingAction(
  input: unknown,
): Promise<{ ok: false; error: string } | { ok: true }> {
  try {
    const userId = await requireUserId();
    const parsed = onboardingSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
    const { baseCurrency, timezone, account } = parsed.data;
    await createAccount(userId, { ...account, currency: baseCurrency });
    await prisma.user.update({
      where: { id: userId },
      data: { baseCurrency, timezone, onboardingCompleted: true },
    });
  } catch (error) {
    if (error instanceof ServiceError) return { ok: false, error: error.message };
    console.error("[onboarding]", error instanceof Error ? error.name : "unknown");
    return { ok: false, error: "Something went wrong. Please try again." };
  }
  redirect("/");
}
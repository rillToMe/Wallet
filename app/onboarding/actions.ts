"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUserId } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { serializableTransaction } from "@/lib/db/transaction";
import { calendarDateSchema, createAccountSchema, moneyInputSchema } from "@/lib/validation/schemas";
import { parseMinorUnits } from "@/lib/domain/money";
import { ServiceError } from "@/lib/services/errors";

const onboardingSchema = z.object({
  baseCurrency: z.enum(["IDR", "USD"]),
  timezone: z.string().min(1).max(64).refine((value) => { try { new Intl.DateTimeFormat("en", { timeZone: value }); return true; } catch { return false; } }, "Invalid timezone"),
  account: createAccountSchema,
  nextIncomeDate: calendarDateSchema.nullable().default(null),
  expectedIncome: moneyInputSchema.nullable().default(null),
});

export async function completeOnboardingAction(
  input: unknown,
): Promise<{ ok: false; error: string } | { ok: true }> {
  try {
    const userId = await requireUserId();
    const parsed = onboardingSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
    const { baseCurrency, timezone, account, nextIncomeDate, expectedIncome } = parsed.data;
    await serializableTransaction(async (tx) => {
      const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
      if (user.onboardingCompleted) return;
      const first = await tx.account.create({ data: { userId, name: account.name, type: account.type, currency: baseCurrency, initialBalanceMinor: parseMinorUnits(account.initialBalance, baseCurrency), color: account.color, icon: account.icon } });
      await tx.user.update({ where: { id: userId }, data: { baseCurrency, pklCurrency: baseCurrency, timezone, defaultAccountId: first.id, nextIncomeDate, expectedIncomeMinor: expectedIncome ? parseMinorUnits(expectedIncome, baseCurrency) : null, onboardingCompleted: true } });
    });
  } catch (error) {
    if (error instanceof ServiceError) return { ok: false, error: error.message };
    console.error("[onboarding]", error instanceof Error ? error.name : "unknown");
    return { ok: false, error: "Something went wrong. Please try again." };
  }
  redirect("/");
}

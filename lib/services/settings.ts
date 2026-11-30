import type { z } from "zod";
import { prisma } from "../db/prisma";
import { serializableTransaction } from "../db/transaction";
import { isCurrency, parseMinorUnits } from "../domain/money";
import type { pklSettingsSchema, preferencesSchema } from "../validation/schemas";
import { ServiceError } from "./errors";
import { profilePhotoKey } from "./profile";
import { removeStoredFile } from "../storage/files";

export async function savePreferences(userId: string, input: z.infer<typeof preferencesSchema>) {
  return serializableTransaction(async (tx) => {
    if (input.defaultAccountId && !await tx.account.findFirst({ where: { id: input.defaultAccountId, userId, archivedAt: null } })) throw new ServiceError("VALIDATION", "Choose an active account you own");
    if (!input.defaultAccountId && await tx.account.count({ where: { userId, archivedAt: null } })) throw new ServiceError("VALIDATION", "Choose a default account");
    await tx.user.update({ where: { id: userId }, data: input });
  });
}

export async function savePklSettings(userId: string, input: z.infer<typeof pklSettingsSchema>) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (!isCurrency(user.pklCurrency)) throw new ServiceError("VALIDATION", "Unsupported currency");
  const currency = user.pklCurrency;
  await prisma.user.update({ where: { id: userId }, data: { survivalMode: input.survivalMode, nextIncomeDate: input.nextIncomeDate, expectedIncomeMinor: input.expectedIncome === null ? null : parseMinorUnits(input.expectedIncome, currency), emergencyFundMinor: parseMinorUnits(input.emergencyFund, currency), dailyBaselineMinor: input.dailyBaseline === null ? null : parseMinorUnits(input.dailyBaseline, currency) } });
}

export async function deleteUserData(userId: string, confirmation: string) {
  if (confirmation !== "DELETE") throw new ServiceError("VALIDATION", "Type DELETE to confirm permanent account deletion");
  await removeStoredFile(userId, async (tx) => {
    const user = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { image: true } });
    const deleted = await tx.user.deleteMany({ where: { id: userId, image: user.image } });
    if (deleted.count !== 1) throw new ServiceError("CONFLICT", "Your profile changed during deletion. Please try again.");
    return { previousKey: profilePhotoKey(userId, user.image), value: undefined };
  });
}

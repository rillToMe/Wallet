import { prisma } from "../db/prisma";
import { serializableTransaction } from "../db/transaction";
import { parseMinorUnits } from "../domain/money";
import { ServiceError } from "./errors";
import type { z } from "zod";
import type {
  createAccountSchema,
  updateAccountSchema,
} from "../validation/schemas";

export async function listAccounts(userId: string) {
  return prisma.account.findMany({
    where: { userId },
    orderBy: [{ archivedAt: "asc" }, { createdAt: "asc" }],
  });
}

export async function getAccount(userId: string, id: string) {
  const account = await prisma.account.findFirst({ where: { id, userId } });
  if (!account) throw new ServiceError("NOT_FOUND", "Account not found");
  return account;
}

export async function createAccount(
  userId: string,
  input: z.infer<typeof createAccountSchema>,
) {
  const initialBalanceMinor = parseMinorUnits(input.initialBalance, input.currency);
  return serializableTransaction(async (tx) => {
  const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
  const account = await tx.account.create({
    data: {
      userId,
      name: input.name,
      type: input.type,
      currency: input.currency,
      initialBalanceMinor,
      color: input.color,
      icon: input.icon,
    },
  });
  if (!user.defaultAccountId) {
    await tx.user.update({
      where: { id: userId },
      data: { defaultAccountId: account.id },
    });
  }
  return account;
  });
}

export async function updateAccount(
  userId: string,
  input: z.infer<typeof updateAccountSchema>,
) {
  await getAccount(userId, input.id);
  return prisma.account.update({
    where: { id: input.id },
    data: { name: input.name, type: input.type, color: input.color, icon: input.icon },
  });
}

export async function adjustInitialBalance(
  userId: string,
  id: string,
  amount: string,
) {
  const account = await getAccount(userId, id);
  const initialBalanceMinor = parseMinorUnits(amount, account.currency as "IDR" | "USD");
  return prisma.account.update({
    where: { id },
    data: { initialBalanceMinor },
  });
}

export async function setAccountArchived(userId: string, id: string, archived: boolean) {
  const account = await getAccount(userId, id);
  if (archived) {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (user.defaultAccountId === id) {
      throw new ServiceError("VALIDATION", "Choose another default account before archiving this one");
    }
  }
  return prisma.account.update({
    where: { id: account.id },
    data: { archivedAt: archived ? new Date() : null },
  });
}

export async function setDefaultAccount(userId: string, id: string) {
  const account = await getAccount(userId, id);
  if (account.archivedAt) {
    throw new ServiceError("VALIDATION", "Archived accounts cannot be the default");
  }
  await prisma.user.update({
    where: { id: userId },
    data: { defaultAccountId: id },
  });
}

export async function deleteAccount(userId: string, id: string) {
  await getAccount(userId, id);
  const count = await prisma.transaction.count({
    where: { OR: [{ accountId: id }, { toAccountId: id }] },
  });
  if (count > 0) {
    throw new ServiceError(
      "CONFLICT",
      "This account has transactions. Archive it instead of deleting.",
    );
  }
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const replacement = user.defaultAccountId === id ? await prisma.account.findFirst({ where: { userId, id: { not: id }, archivedAt: null }, orderBy: { createdAt: "asc" } }) : null;
  await prisma.$transaction([
    ...(user.defaultAccountId === id
      ? [
          prisma.user.update({
            where: { id: userId },
            data: { defaultAccountId: replacement?.id ?? null },
          }),
        ]
      : []),
    prisma.account.delete({ where: { id } }),
  ]);
}

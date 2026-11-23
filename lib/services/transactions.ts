import { prisma } from "../db/prisma";
import { parseMinorUnits } from "../domain/money";
import { addDays, todayInTimezone } from "../domain/dates";
import { ServiceError } from "./errors";
import type { z } from "zod";
import type {
  createTransactionSchema,
  transactionFiltersSchema,
} from "../validation/schemas";

type CreateInput = z.infer<typeof createTransactionSchema>;
type Filters = z.infer<typeof transactionFiltersSchema>;

const MIN_DATE = new Date(Date.UTC(2000, 0, 1));
const PAGE_SIZE = 25;

async function assertDateInRange(userId: string, date: Date) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { timezone: true },
  });
  const max = addDays(todayInTimezone(user.timezone), 366);
  if (date < MIN_DATE || date > max) {
    throw new ServiceError("VALIDATION", "Transaction date is out of the allowed range");
  }
}

async function getOwnedActiveAccount(userId: string, id: string) {
  const account = await prisma.account.findFirst({ where: { id, userId } });
  if (!account) throw new ServiceError("NOT_FOUND", "Account not found");
  if (account.archivedAt) {
    throw new ServiceError("VALIDATION", "Archived accounts cannot receive transactions");
  }
  return account;
}

async function assertCategoryMatches(
  userId: string,
  categoryId: string | null | undefined,
  kind: "INCOME" | "EXPENSE",
) {
  if (!categoryId) return;
  const category = await prisma.category.findFirst({ where: { id: categoryId, userId } });
  if (!category) throw new ServiceError("NOT_FOUND", "Category not found");
  if (category.kind !== kind) {
    throw new ServiceError("VALIDATION", "Category does not match the transaction type");
  }
}

async function buildData(userId: string, input: CreateInput) {
  await assertDateInRange(userId, input.transactionDate);
  const account = await getOwnedActiveAccount(userId, input.accountId);
  const currency = account.currency as "IDR" | "USD";
  const magnitude = parseMinorUnits(input.amount, currency);
  if (magnitude <= 0n) {
    throw new ServiceError("VALIDATION", "Amount must be greater than zero");
  }

  const common = {
    userId,
    currency,
    accountId: input.accountId,
    transactionDate: input.transactionDate,
    description: input.description || null,
    merchant: input.merchant || null,
    notes: input.notes || null,
  };

  if (input.type === "TRANSFER") {
    if (input.toAccountId === input.accountId) {
      throw new ServiceError("VALIDATION", "Source and destination must differ");
    }
    const destination = await getOwnedActiveAccount(userId, input.toAccountId);
    if (destination.currency !== account.currency) {
      throw new ServiceError(
        "VALIDATION",
        "Cross-currency transfers are not supported yet; use accounts with the same currency",
      );
    }
    return {
      ...common,
      type: "TRANSFER" as const,
      amountMinor: magnitude,
      toAccountId: input.toAccountId,
      toAmountMinor: magnitude,
      categoryId: null,
    };
  }

  await assertCategoryMatches(userId, input.categoryId, input.type);

  if (input.type === "EXPENSE" && input.isRefund) {
    if (!input.refundOfId) {
      throw new ServiceError("VALIDATION", "Choose the original expense for this refund");
    }
    const original = await prisma.transaction.findFirst({
      where: { id: input.refundOfId, userId, type: "EXPENSE" },
    });
    if (!original || original.amountMinor <= 0n) {
      throw new ServiceError("NOT_FOUND", "Original expense not found");
    }
    const priorRefunds = await prisma.transaction.aggregate({
      where: { refundOfId: original.id },
      _sum: { amountMinor: true },
    });
    const refunded = -(priorRefunds._sum.amountMinor ?? 0n);
    if (magnitude > original.amountMinor - refunded) {
      throw new ServiceError("VALIDATION", "Refund exceeds the remaining original amount");
    }
    return {
      ...common,
      type: "EXPENSE" as const,
      amountMinor: -magnitude,
      categoryId: input.categoryId ?? original.categoryId,
      refundOfId: original.id,
    };
  }

  return {
    ...common,
    type: input.type,
    amountMinor: magnitude,
    categoryId: input.categoryId ?? null,
  };
}

export async function createTransaction(userId: string, input: CreateInput) {
  const data = await buildData(userId, input);
  return prisma.transaction.create({ data });
}

export async function updateTransaction(userId: string, id: string, input: CreateInput) {
  const existing = await prisma.transaction.findFirst({ where: { id, userId } });
  if (!existing) throw new ServiceError("NOT_FOUND", "Transaction not found");
  const data = await buildData(userId, input);
  return prisma.transaction.update({
    where: { id },
    data: {
      ...data,
      toAccountId: data.type === "TRANSFER" ? data.toAccountId : null,
      toAmountMinor: data.type === "TRANSFER" ? data.toAmountMinor : null,
      refundOfId: "refundOfId" in data ? data.refundOfId : null,
    },
  });
}

export async function deleteTransaction(userId: string, id: string) {
  const existing = await prisma.transaction.findFirst({ where: { id, userId } });
  if (!existing) throw new ServiceError("NOT_FOUND", "Transaction not found");
  await prisma.transaction.delete({ where: { id } });
}

export async function getTransaction(userId: string, id: string) {
  const transaction = await prisma.transaction.findFirst({
    where: { id, userId },
    include: { account: true, toAccount: true, category: true, refundOf: true },
  });
  if (!transaction) throw new ServiceError("NOT_FOUND", "Transaction not found");
  return transaction;
}

export async function listTransactions(userId: string, filters: Filters) {
  const where = {
    userId,
    ...(filters.type ? { type: filters.type } : {}),
    ...(filters.accountId
      ? { OR: [{ accountId: filters.accountId }, { toAccountId: filters.accountId }] }
      : {}),
    ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
    ...(filters.from || filters.to
      ? {
          transactionDate: {
            ...(filters.from ? { gte: filters.from } : {}),
            ...(filters.to ? { lte: filters.to } : {}),
          },
        }
      : {}),
    ...(filters.q
      ? {
          AND: [
            {
              OR: [
                { description: { contains: filters.q, mode: "insensitive" as const } },
                { merchant: { contains: filters.q, mode: "insensitive" as const } },
              ],
            },
          ],
        }
      : {}),
  };

  const rows = await prisma.transaction.findMany({
    where,
    orderBy: [{ transactionDate: "desc" }, { id: "desc" }],
    take: PAGE_SIZE + 1,
    ...(filters.cursor ? { cursor: { id: filters.cursor }, skip: 1 } : {}),
    include: { account: true, toAccount: true, category: true },
  });

  const hasMore = rows.length > PAGE_SIZE;
  const items = hasMore ? rows.slice(0, PAGE_SIZE) : rows;
  return {
    items,
    nextCursor: hasMore ? items[items.length - 1].id : null,
  };
}

export async function recentTransactions(userId: string, take = 5) {
  return prisma.transaction.findMany({
    where: { userId },
    orderBy: [{ transactionDate: "desc" }, { id: "desc" }],
    take,
    include: { account: true, toAccount: true, category: true },
  });
}
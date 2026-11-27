import { prisma } from "../db/prisma";
import { Prisma } from "@prisma/client";
import { serializableTransaction } from "../db/transaction";
import { parseMinorUnits } from "../domain/money";
import { addDays, todayInTimezone } from "../domain/dates";
import { ServiceError } from "./errors";
import type { z } from "zod";
import type {
  createTransactionSchema,
  transactionFiltersSchema,
} from "../validation/schemas";

type CreateInput = z.infer<typeof createTransactionSchema>;
type Filters = Omit<z.infer<typeof transactionFiltersSchema>, "sort"> & { sort?: z.infer<typeof transactionFiltersSchema>["sort"] };

const MIN_DATE = new Date(Date.UTC(2000, 0, 1));
const PAGE_SIZE = 25;

async function assertDateInRange(db: Prisma.TransactionClient, userId: string, date: Date) {
  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: { timezone: true },
  });
  const max = addDays(todayInTimezone(user.timezone), 366);
  if (date < MIN_DATE || date > max) {
    throw new ServiceError("VALIDATION", "Transaction date is out of the allowed range");
  }
}

async function getOwnedActiveAccount(db: Prisma.TransactionClient, userId: string, id: string, existingId?: string) {
  const account = await db.account.findFirst({ where: { id, userId } });
  if (!account) throw new ServiceError("NOT_FOUND", "Account not found");
  if (account.archivedAt && id !== existingId) {
    throw new ServiceError("VALIDATION", "Archived accounts cannot receive transactions");
  }
  return account;
}

async function assertCategoryMatches(
  db: Prisma.TransactionClient,
  userId: string,
  categoryId: string | null | undefined,
  kind: "INCOME" | "EXPENSE",
) {
  if (!categoryId) return;
  const category = await db.category.findFirst({ where: { id: categoryId, userId } });
  if (!category) throw new ServiceError("NOT_FOUND", "Category not found");
  if (category.kind !== kind) {
    throw new ServiceError("VALIDATION", "Category does not match the transaction type");
  }
}

async function buildData(db: Prisma.TransactionClient, userId: string, input: CreateInput, existing?: { id: string; accountId: string; toAccountId: string | null; categoryId: string | null }) {
  await assertDateInRange(db, userId, input.transactionDate);
  const account = await getOwnedActiveAccount(db, userId, input.accountId, existing?.accountId);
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
    const destination = await getOwnedActiveAccount(db, userId, input.toAccountId, existing?.toAccountId ?? undefined);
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

  await assertCategoryMatches(db, userId, input.categoryId, input.type);
  if (input.categoryId && input.categoryId !== existing?.categoryId) {
    const category = await db.category.findFirst({ where: { id: input.categoryId, userId } });
    if (category?.archivedAt) throw new ServiceError("VALIDATION", "Choose an active category");
  }

  if (input.type === "EXPENSE" && input.isRefund) {
    if (!input.refundOfId) {
      return { ...common, type: "EXPENSE" as const, amountMinor: -magnitude, categoryId: input.categoryId ?? null, refundOfId: null };
    }
    const original = await db.transaction.findFirst({
      where: { id: input.refundOfId, userId, type: "EXPENSE" },
    });
    if (!original || original.amountMinor <= 0n) {
      throw new ServiceError("NOT_FOUND", "Original expense not found");
    }
    if (original.id === existing?.id || original.currency !== currency) throw new ServiceError("VALIDATION", "Refund must reference another expense in the same currency");
    const priorRefunds = await db.transaction.aggregate({
      where: { userId, refundOfId: original.id, ...(existing ? { id: { not: existing.id } } : {}) },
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
  return serializableTransaction(async (tx) => {
    const data = await buildData(tx, userId, input);
    return tx.transaction.create({ data });
  });
}

export async function updateTransaction(userId: string, id: string, input: CreateInput) {
  return serializableTransaction(async (tx) => {
  const existing = await tx.transaction.findFirst({ where: { id, userId } });
  if (!existing) throw new ServiceError("NOT_FOUND", "Transaction not found");
  const data = await buildData(tx, userId, input, existing);
  const refunds = await tx.transaction.aggregate({ where: { userId, refundOfId: id }, _sum: { amountMinor: true }, _count: true });
  if (refunds._count && (data.type !== "EXPENSE" || data.amountMinor <= 0n || data.amountMinor < -(refunds._sum.amountMinor ?? 0n) || data.currency !== existing.currency)) throw new ServiceError("VALIDATION", "This edit would invalidate linked refunds. Update those refunds first.");
  return tx.transaction.update({
    where: { id, userId },
    data: {
      ...data,
      toAccountId: data.type === "TRANSFER" ? data.toAccountId : null,
      toAmountMinor: data.type === "TRANSFER" ? data.toAmountMinor : null,
      refundOfId: "refundOfId" in data ? data.refundOfId : null,
    },
  });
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
  if (filters.from && filters.to && filters.from > filters.to) throw new ServiceError("VALIDATION", "Start date must not follow end date");
  if (filters.cursor && !await prisma.transaction.findFirst({ where: { id: filters.cursor, userId }, select: { id: true } })) throw new ServiceError("NOT_FOUND", "Transaction cursor not found");
  const orderBy: Prisma.TransactionOrderByWithRelationInput[] = filters.sort?.startsWith("amount") ? [{ currency: "asc" }, { amountMinor: filters.sort === "amount-asc" ? "asc" : "desc" }, { id: "desc" }] : [{ transactionDate: filters.sort === "date-asc" ? "asc" : "desc" }, { id: "desc" }];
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
    orderBy,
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

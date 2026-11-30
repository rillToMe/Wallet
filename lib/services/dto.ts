import type { Account, Category, Transaction } from "@prisma/client";

// BigInt is not safe across the server/client boundary - map to string DTOs.

export interface AccountDTO {
  id: string;
  name: string;
  type: Account["type"];
  currency: string;
  initialBalanceMinor: string;
  color: string;
  icon: string;
  archived: boolean;
}

export interface CategoryDTO {
  id: string;
  name: string;
  kind: Category["kind"];
  icon: string;
  color: string;
  archived: boolean;
}

export interface TransactionDTO {
  id: string;
  type: Transaction["type"];
  amountMinor: string;
  currency: string;
  accountId: string;
  accountName: string;
  toAccountId: string | null;
  toAccountName: string | null;
  categoryId: string | null;
  categoryName: string | null;
  categoryIcon: string | null;
  categoryColor: string | null;
  description: string | null;
  merchant: string | null;
  notes: string | null;
  transactionDate: string;
  refundOfId: string | null;
}

export function toAccountDTO(a: Account): AccountDTO {
  return {
    id: a.id,
    name: a.name,
    type: a.type,
    currency: a.currency,
    initialBalanceMinor: a.initialBalanceMinor.toString(),
    color: a.color,
    icon: a.icon,
    archived: a.archivedAt !== null,
  };
}

export function toCategoryDTO(c: Category): CategoryDTO {
  return {
    id: c.id,
    name: c.name,
    kind: c.kind,
    icon: c.icon,
    color: c.color,
    archived: c.archivedAt !== null,
  };
}

type TransactionWithRelations = Transaction & {
  account: Account;
  toAccount?: Account | null;
  category?: Category | null;
};

export function toTransactionDTO(t: TransactionWithRelations): TransactionDTO {
  return {
    id: t.id,
    type: t.type,
    amountMinor: t.amountMinor.toString(),
    currency: t.currency,
    accountId: t.accountId,
    accountName: t.account.name,
    toAccountId: t.toAccountId,
    toAccountName: t.toAccount?.name ?? null,
    categoryId: t.categoryId,
    categoryName: t.category?.name ?? null,
    categoryIcon: t.category?.icon ?? null,
    categoryColor: t.category?.color ?? null,
    description: t.description,
    merchant: t.merchant,
    notes: t.notes,
    transactionDate: t.transactionDate.toISOString().slice(0, 10),
    refundOfId: t.refundOfId,
  };
}

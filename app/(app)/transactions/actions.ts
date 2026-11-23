"use server";

import { revalidatePath } from "next/cache";
import { requireUserId } from "@/lib/auth/session";
import {
  createTransactionSchema,
  transactionFiltersSchema,
} from "@/lib/validation/schemas";
import * as transactions from "@/lib/services/transactions";
import { ServiceError } from "@/lib/services/errors";
import { toTransactionDTO, type TransactionDTO } from "@/lib/services/dto";
import type { ActionResult } from "../accounts/actions";

function fail(error: unknown): ActionResult<never> {
  if (error instanceof ServiceError) return { ok: false, error: error.message };
  console.error("[transactions action]", error instanceof Error ? error.name : "unknown");
  return { ok: false, error: "Something went wrong. Please try again." };
}

export async function createTransactionAction(
  input: unknown,
): Promise<ActionResult<TransactionDTO>> {
  try {
    const userId = await requireUserId();
    const parsed = createTransactionSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
    const transaction = await transactions.createTransaction(userId, parsed.data);
    const full = await transactions.getTransaction(userId, transaction.id);
    revalidatePath("/", "layout");
    return { ok: true, data: toTransactionDTO(full) };
  } catch (error) {
    return fail(error);
  }
}

export async function updateTransactionAction(
  id: string,
  input: unknown,
): Promise<ActionResult<TransactionDTO>> {
  try {
    const userId = await requireUserId();
    const parsed = createTransactionSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
    await transactions.updateTransaction(userId, id, parsed.data);
    const full = await transactions.getTransaction(userId, id);
    revalidatePath("/", "layout");
    return { ok: true, data: toTransactionDTO(full) };
  } catch (error) {
    return fail(error);
  }
}

export async function deleteTransactionAction(id: string): Promise<ActionResult<null>> {
  try {
    const userId = await requireUserId();
    await transactions.deleteTransaction(userId, id);
    revalidatePath("/", "layout");
    return { ok: true, data: null };
  } catch (error) {
    return fail(error);
  }
}

export async function listTransactionsAction(input: unknown): Promise<
  ActionResult<{ items: TransactionDTO[]; nextCursor: string | null }>
> {
  try {
    const userId = await requireUserId();
    const parsed = transactionFiltersSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
    const result = await transactions.listTransactions(userId, parsed.data);
    return {
      ok: true,
      data: { items: result.items.map(toTransactionDTO), nextCursor: result.nextCursor },
    };
  } catch (error) {
    return fail(error);
  }
}
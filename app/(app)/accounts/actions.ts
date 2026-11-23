"use server";

import { revalidatePath } from "next/cache";
import { requireUserId } from "@/lib/auth/session";
import {
  createAccountSchema,
  updateAccountSchema,
  moneyInputSchema,
} from "@/lib/validation/schemas";
import * as accounts from "@/lib/services/accounts";
import { ServiceError } from "@/lib/services/errors";
import { toAccountDTO, type AccountDTO } from "@/lib/services/dto";

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function fail(error: unknown): ActionResult<never> {
  if (error instanceof ServiceError) return { ok: false, error: error.message };
  console.error("[accounts action]", error instanceof Error ? error.name : "unknown");
  return { ok: false, error: "Something went wrong. Please try again." };
}

export async function createAccountAction(input: unknown): Promise<ActionResult<AccountDTO>> {
  try {
    const userId = await requireUserId();
    const parsed = createAccountSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
    const account = await accounts.createAccount(userId, parsed.data);
    revalidatePath("/", "layout");
    return { ok: true, data: toAccountDTO(account) };
  } catch (error) {
    return fail(error);
  }
}

export async function updateAccountAction(input: unknown): Promise<ActionResult<AccountDTO>> {
  try {
    const userId = await requireUserId();
    const parsed = updateAccountSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
    const account = await accounts.updateAccount(userId, parsed.data);
    revalidatePath("/", "layout");
    return { ok: true, data: toAccountDTO(account) };
  } catch (error) {
    return fail(error);
  }
}

export async function adjustInitialBalanceAction(
  id: string,
  amount: string,
): Promise<ActionResult<AccountDTO>> {
  try {
    const userId = await requireUserId();
    const parsed = moneyInputSchema.safeParse(amount);
    if (!parsed.success) return { ok: false, error: "Enter a valid amount" };
    const account = await accounts.adjustInitialBalance(userId, id, parsed.data);
    revalidatePath("/", "layout");
    return { ok: true, data: toAccountDTO(account) };
  } catch (error) {
    return fail(error);
  }
}

export async function archiveAccountAction(
  id: string,
  archived: boolean,
): Promise<ActionResult<AccountDTO>> {
  try {
    const userId = await requireUserId();
    const account = await accounts.setAccountArchived(userId, id, archived);
    revalidatePath("/", "layout");
    return { ok: true, data: toAccountDTO(account) };
  } catch (error) {
    return fail(error);
  }
}

export async function setDefaultAccountAction(id: string): Promise<ActionResult<null>> {
  try {
    const userId = await requireUserId();
    await accounts.setDefaultAccount(userId, id);
    revalidatePath("/", "layout");
    return { ok: true, data: null };
  } catch (error) {
    return fail(error);
  }
}

export async function deleteAccountAction(id: string): Promise<ActionResult<null>> {
  try {
    const userId = await requireUserId();
    await accounts.deleteAccount(userId, id);
    revalidatePath("/", "layout");
    return { ok: true, data: null };
  } catch (error) {
    return fail(error);
  }
}
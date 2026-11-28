import { revalidatePath } from "next/cache";
import { requireUserId } from "../auth/session";
import { actionError } from "./action-errors";

export type MutationResult<T = null> = { ok: true; data: T } | { ok: false; error: string };

export async function mutate<T>(work: (userId: string) => Promise<T>, refresh = true): Promise<MutationResult<T>> {
  try {
    const data = await work(await requireUserId());
    if (refresh) revalidatePath("/", "layout");
    return { ok: true, data };
  } catch (error) {
    return actionError(error);
  }
}

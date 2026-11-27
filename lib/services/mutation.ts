import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { requireUserId } from "../auth/session";
import { MoneyError } from "../domain/money";
import { ServiceError } from "./errors";

export type MutationResult<T = null> = { ok: true; data: T } | { ok: false; error: string };

export async function mutate<T>(work: (userId: string) => Promise<T>, refresh = true): Promise<MutationResult<T>> {
  try {
    const data = await work(await requireUserId());
    if (refresh) revalidatePath("/", "layout");
    return { ok: true, data };
  } catch (error) {
    if (error instanceof ZodError) return { ok: false, error: error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ") };
    if (error instanceof ServiceError || error instanceof MoneyError) return { ok: false, error: error.message };
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return { ok: false, error: "A record with these details already exists." };
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") return { ok: false, error: "Data changed during this request. Please try again." };
    console.error("[mutation]", error instanceof Error ? error.name : "unknown");
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

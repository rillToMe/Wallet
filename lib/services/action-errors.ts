import { getLanguage } from "../i18n/server";
import { localizeError } from "../i18n/errors";
import { ZodError } from "zod";
import { MoneyError } from "../domain/money";
import { ServiceError } from "./errors";

export async function actionError(error: unknown): Promise<{ ok: false; error: string }> {
  const expected = error instanceof ZodError || error instanceof MoneyError || error instanceof ServiceError
    || error instanceof Error && error.message === "UNAUTHORIZED"
    || typeof error === "object" && error !== null && "code" in error && (error.code === "P2002" || error.code === "P2034");
  if (!expected) console.error("[action]", error instanceof Error ? error.name : "unknown");
  return { ok: false, error: localizeError(error, await getLanguage()) };
}

"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { languageSchema } from "@/lib/validation/schemas";
import { LANGUAGE_COOKIE } from "@/lib/i18n";

export async function setLanguageAction(input: unknown): Promise<{ ok: boolean }> {
  const parsed = languageSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  try {
    const session = await getSession();
    if (session) await prisma.user.update({ where: { id: session.user.id }, data: { language: parsed.data } });
    const store = await cookies();
    store.set(LANGUAGE_COOKIE, parsed.data, {
      path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", httpOnly: true,
      secure: process.env.NODE_ENV === "production",
    });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (error) {
    console.error("[language]", error instanceof Error ? error.name : "unknown");
    return { ok: false };
  }
}

import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { getSession } from "../auth/session";
import { prisma } from "../db/prisma";
import { getTranslator, LANGUAGE_COOKIE, resolveLanguage } from ".";

export const getLanguage = cache(async () => {
  const session = await getSession();
  if (session) {
    const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { language: true } });
    if (user) return resolveLanguage(user.language);
  }
  return resolveLanguage((await cookies()).get(LANGUAGE_COOKIE)?.value);
});

export async function getTranslations() {
  return getTranslator(await getLanguage());
}

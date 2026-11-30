import Link from "next/link";
import { SearchX } from "lucide-react";
import { getTranslations } from "@/lib/i18n/server";

export default async function NotFound() {
  const t = await getTranslations();
  return <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-start justify-center gap-4 p-4 md:p-8">
    <SearchX className="size-12" aria-hidden />
    <h1 className="font-display text-3xl font-bold">{t("Nothing here")}</h1>
    <p>{t("This page could not be found.")}</p>
    <Link href="/dashboard" className="inline-flex min-h-11 items-center rounded-sm border-2 border-border bg-primary px-4 font-bold shadow-md">{t("Back to dashboard")}</Link>
  </main>;
}

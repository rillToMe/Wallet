"use client";

import { Construction } from "lucide-react";
import { useI18n } from "@/components/i18n/language-provider";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  const { t } = useI18n();
  return <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-start justify-center gap-4 p-4 md:p-8">
    <Construction className="size-12" aria-hidden />
    <h1 className="font-display text-3xl font-bold">{t("Something went wrong.")}</h1>
    <p role="alert">{t("Something went wrong. Please try again.")}</p>
    <Button onClick={retry}>{t("Retry")}</Button>
  </main>;
}

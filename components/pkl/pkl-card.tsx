import Link from "next/link";
import { MoneyText } from "@/components/ui/money-text";
import { StatusChip } from "@/components/ui/status-chip";
import type { PklData } from "@/lib/services/pkl";
import { enumLabel, getTranslator, type Language } from "@/lib/i18n";

export function PklCard({ data, language }: { data: PklData; language: Language }) {
  const t = getTranslator(language);
  return <section className="min-w-0 rounded-sm border-2 border-border bg-surface p-5 shadow-md">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-display text-xl font-bold">{t("Survival mode")}</h2><p className="text-sm text-muted-foreground">{enumLabel(data.survivalMode, t)}</p></div><StatusChip status={data.status} language={language} /></div>
    <p className="mt-4 text-sm font-bold uppercase">{t("Safe to spend today")}</p><p className="mt-2 text-3xl"><MoneyText minor={data.safeToSpendToday} currency={data.currency} locale={data.locale} /></p>
    {data.daysRemaining === null ? <Link className="mt-3 inline-flex min-h-11 items-center font-bold underline" href="/settings#pkl">{t(data.incomeDateExpired ? "Update your next income date" : "Set your next income date")}</Link> : <p className="mt-3 text-sm">{t("Daily limit")}: <MoneyText minor={data.dailyLimit} currency={data.currency} locale={data.locale} /> · {t("{count} days to income", { count: data.daysRemaining })}</p>}
    {data.available === null && <Link href="/settings#rates" className="mt-2 inline-flex min-h-11 items-center font-bold underline">{t("Add missing exchange rates")}</Link>}
    <Link href="/pkl" className="mt-3 inline-flex min-h-11 items-center font-bold underline">{t("View calculation and runway")}</Link>
  </section>;
}

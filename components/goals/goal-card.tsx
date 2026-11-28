import Link from "next/link";
import type { GoalView } from "@/lib/services/goals";
import { MoneyText } from "@/components/ui/money-text";
import { enumLabel, getTranslator, type Language } from "@/lib/i18n";

export function GoalCard({ goal, locale, language }: { goal: GoalView; locale: string; language: Language }) {
  const t = getTranslator(language);
  return <section className="min-w-0 rounded-sm border-2 border-border bg-surface p-4 shadow-md">
    <h3 className="break-words font-display text-xl font-bold"><Link className="inline-flex min-h-11 items-center underline" href={`/goals/${goal.id}`}>{goal.name}</Link></h3>
    <p className="text-sm">{t("Priority {priority} · {status}", { priority: goal.priority, status: enumLabel(goal.status, t) })}{goal.deadline ? ` · ${t("Due {date}", { date: goal.deadline })}` : ""}</p>
    <p className="mt-4 break-words text-lg"><MoneyText minor={goal.current} currency={goal.currency} locale={locale} /> / <MoneyText minor={goal.targetMinor} currency={goal.currency} locale={locale} /></p>
    <div role="progressbar" aria-label={t("{name} progress", { name: goal.name })} aria-valuemin={0} aria-valuemax={100} aria-valuenow={goal.fill} aria-valuetext={t("{value} percent", { value: goal.progress.toFixed(1) })} className="mt-3 h-6 border-2 border-border bg-muted"><div className="h-full bg-accent" style={{ width: `${goal.fill}%` }} /></div>
    <p className="mt-2 text-sm font-bold">{t("{value}% reserved", { value: goal.progress.toFixed(1) })}</p>
  </section>;
}

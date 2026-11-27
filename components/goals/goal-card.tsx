import Link from "next/link";
import type { GoalView } from "@/lib/services/goals";
import { MoneyText } from "@/components/ui/money-text";

export function GoalCard({ goal, locale }: { goal: GoalView; locale: string }) {
  return <section className="min-w-0 rounded-sm border-2 border-border bg-surface p-4 shadow-md"><h3 className="break-words font-display text-xl font-bold"><Link className="inline-flex min-h-11 items-center underline" href={`/goals/${goal.id}`}>{goal.name}</Link></h3><p className="text-sm">Priority {goal.priority} · {goal.status}{goal.deadline ? ` · Due ${goal.deadline}` : ""}</p><p className="mt-4 break-words text-lg"><MoneyText minor={goal.current} currency={goal.currency} locale={locale} /> / <MoneyText minor={goal.targetMinor} currency={goal.currency} locale={locale} /></p><div role="progressbar" aria-label={`${goal.name} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={goal.fill} aria-valuetext={`${goal.progress.toFixed(1)} percent`} className="mt-3 h-6 border-2 border-border bg-muted"><div className="h-full bg-accent" style={{ width: `${goal.fill}%` }} /></div><p className="mt-2 text-sm font-bold">{goal.progress.toFixed(1)}% reserved</p></section>;
}

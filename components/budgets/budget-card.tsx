import type { ReactNode } from "react";
import { MoneyText } from "@/components/ui/money-text";
import { StatusChip } from "@/components/ui/status-chip";
import type { BudgetView } from "@/lib/services/budgets";
import { BUDGET_THRESHOLDS } from "@/lib/domain/budgets/constants";
import { getTranslator, type Language } from "@/lib/i18n";

export function BudgetCard({ budget, locale, language, children }: { budget: BudgetView; locale: string; language: Language; children?: ReactNode }) {
  const t = getTranslator(language);
  const name = budget.categoryId ? budget.name : t("Overall monthly budget");
  return <section className="min-w-0 rounded-sm border-2 border-border bg-surface p-4 shadow-md">
    <h3 className="break-words font-display text-xl font-bold">{name}</h3>
    <p className="mt-3 break-words text-lg">{budget.spent === null ? "N/A" : <MoneyText minor={budget.spent} currency={budget.currency} locale={locale} />} / <MoneyText minor={budget.amountMinor} currency={budget.currency} locale={locale} /></p>
    <div role="progressbar" aria-label={t("{name} utilization", { name })} aria-valuemin={0} aria-valuemax={100} aria-valuenow={budget.utilization === null ? undefined : budget.fill} aria-valuetext={budget.utilization === null ? t("Exchange rate needed") : t("{value} percent", { value: budget.utilization.toFixed(1) })} className="relative mt-3 h-6 border-2 border-border bg-muted">
      <div className={`h-full ${budget.status === "over" ? "bg-danger" : budget.status === "on-track" ? "bg-success" : "bg-warning"}`} style={{ width: `${budget.fill}%` }} />
      {[BUDGET_THRESHOLDS.warning, BUDGET_THRESHOLDS.high].map((threshold) => <span key={threshold.toString()} className="absolute inset-y-0 w-0.5 bg-border" style={{ left: `${threshold}%` }} />)}
    </div>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><StatusChip status={budget.status} language={language} /><span className="text-sm font-bold">{budget.utilization === null ? t("Add an exchange rate") : t("{value}% used", { value: budget.utilization.toFixed(1) })}</span></div>
    <p className="mt-2 text-sm">{t("Remaining")}: {budget.remaining === null ? "N/A" : <MoneyText minor={budget.remaining} currency={budget.currency} locale={locale} />}</p>{children}
  </section>;
}

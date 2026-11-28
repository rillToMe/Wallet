import Link from "next/link";
import { ArrowUpRight, Wallet, ArrowLeftRight, TrendingUp, TrendingDown, Scale } from "lucide-react";
import { getSession } from "@/lib/auth/session";
import { getDashboardData, type PeriodPreset } from "@/lib/services/dashboard";
import { DynamicIcon, COLOR_CLASSES } from "@/lib/icons";
import { MoneyText } from "@/components/ui/money-text";
import { EmptyState } from "@/components/ui/empty-state";
import { TransactionRow } from "@/components/transactions/transaction-row";
import { PeriodSelector } from "@/components/dashboard/period-selector";
import { AddTransactionButton } from "@/components/dashboard/add-button";
import { BudgetCard } from "@/components/budgets/budget-card";
import { GoalCard } from "@/components/goals/goal-card";
import { PklCard } from "@/components/pkl/pkl-card";
import { getLanguage } from "@/lib/i18n/server";
import { getTranslator, isMessageKey } from "@/lib/i18n";

export const instant = false;

const PRESETS: PeriodPreset[] = ["this-month", "last-month", "last-30d", "custom"];

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; from?: string; to?: string }>;
}) {
  const language = await getLanguage();
  const t = getTranslator(language);
  const session = await getSession();
  const userId = session!.user.id;
  const params = await searchParams;
  const preset = PRESETS.includes(params.period as PeriodPreset)
    ? (params.period as PeriodPreset)
    : "this-month";

  const data = await getDashboardData(userId, preset, params);
  const periodLabel = isMessageKey(data.periodLabel) ? t(data.periodLabel) : data.periodLabel;
  const netNegative = data.net !== null && BigInt(data.net) < 0n;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 p-4 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold">{t("Home")}</h1>
        <PeriodSelector value={preset} />
      </div>

      {!data.hasAccounts ? (
        <div className="mt-8">
          <EmptyState
            icon={Wallet}
            title={t("Add your first wallet")}
            description={t("Dompetin needs at least one account before it can show your financial picture.")}
            action={
              <Link
                href="/accounts"
                className="inline-flex h-11 items-center rounded-sm border-2 border-border bg-primary px-4 font-bold shadow-md"
              >
                {t("Go to Accounts")}
              </Link>
            }
          />
        </div>
      ) : (
        <>
          <section className="mt-6 grid gap-4 lg:grid-cols-12">
            <div className="rounded-md border-[3px] border-border bg-primary p-5 shadow-lg lg:col-span-7">
              <p className="text-sm font-bold uppercase tracking-wide">{t("Total balance")}</p>
              {data.balanceTotal !== null ? (
                <p className="mt-2 text-4xl md:text-5xl">
                  <MoneyText minor={data.balanceTotal} currency={data.baseCurrency} locale={data.locale} />
                </p>
              ) : (
                <div className="mt-2">
                  <p className="font-display text-3xl font-bold">N/A</p>
                  <p className="mt-1 text-sm font-medium">
                    {t("Add an exchange rate in Settings to combine currencies.")}
                  </p>
                  <ul className="mt-2 flex flex-wrap gap-3">
                    {data.balanceByCurrency.map((b) => (
                      <li key={b.currency} className="text-xl">
                        <MoneyText minor={b.minor} currency={b.currency} locale={data.locale} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <Link href="/accounts" className="mt-3 inline-flex items-center gap-1 text-sm font-bold underline decoration-2">
                {t("View accounts")} <ArrowUpRight className="size-4" aria-hidden />
              </Link>
            </div>
            <div className="lg:col-span-5"><PklCard data={data.pkl} language={language} /></div>
          </section>
          <section className="mt-6 grid gap-4 sm:grid-cols-3">
              <StatCard label={t("Income · {period}", { period: periodLabel })} minor={data.income} currency={data.baseCurrency} locale={data.locale} icon={TrendingUp} tone="bg-accent" />
              <StatCard label={t("Expenses · {period}", { period: periodLabel })} minor={data.expenses} currency={data.baseCurrency} locale={data.locale} icon={TrendingDown} tone="bg-secondary" />
              <StatCard label={t("Net cash flow")} minor={data.net} currency={data.baseCurrency} locale={data.locale} icon={Scale} tone={netNegative ? "bg-danger" : "bg-success"} />
          </section>

          <section className="mt-6 grid gap-4 lg:grid-cols-12">
            <div className="min-w-0 rounded-sm border-2 border-border bg-surface p-5 shadow-md lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold">{t("Spending by category")}</h2>
                <span className="text-xs text-muted-foreground">{periodLabel}</span>
              </div>
              {!data.categoriesAvailable ? <p className="mt-4 text-sm">{t("N/A — add missing exchange rates in Settings.")}</p> : data.categories.length === 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">
                  {t("No expenses in this period yet.")}
                </p>
              ) : (
                <ul className="mt-4 flex flex-col gap-3">
                  {data.categories.map((c) => {
                    return (
                      <li key={c.id ?? "uncategorized"}>
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <span className="flex items-center gap-2 font-bold">
                            <span className={`flex size-6 items-center justify-center rounded-sm border-2 border-border ${COLOR_CLASSES[c.color] ?? "bg-muted"}`}>
                              <DynamicIcon name={c.icon} className="size-3.5" />
                            </span>
                            {c.id === "__other" ? t("Other") : c.id === null ? t("Uncategorized") : c.name}
                          </span>
                          <span className="tabular-nums">
                            <MoneyText minor={c.minor} currency={data.baseCurrency} locale={data.locale} />
                            <span className="ml-2 text-xs text-muted-foreground">{c.share.toFixed(1)}%</span>
                          </span>
                        </div>
                        <div className="mt-1 h-3 rounded-none border-2 border-border bg-surface">
                          <div
                            className={`h-full ${COLOR_CLASSES[c.color] ?? "bg-muted"}`}
                            style={{ width: `${Math.max(2, c.share)}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="min-w-0 rounded-sm border-2 border-border bg-surface p-5 shadow-md lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold">{t("Recent transactions")}</h2>
                <Link href="/transactions" className="inline-flex items-center gap-1 text-sm font-bold underline decoration-2">
                  {t("All")} <ArrowUpRight className="size-4" aria-hidden />
                </Link>
              </div>
              {data.recent.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    icon={ArrowLeftRight}
                    title={t("Nothing recorded yet")}
                    description={t("Record your first expense — it takes seconds.")}
                    action={<AddTransactionButton />}
                  />
                </div>
              ) : (
                <ul className="mt-3 divide-y-2 divide-border">
                  {data.recent.map((t) => (
                    <li key={t.id} className="py-2.5">
                      <TransactionRow transaction={t} locale={data.locale} language={language} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
          <section className="mt-8">
            <div className="mb-4 flex items-center justify-between gap-3"><h2 className="font-display text-xl font-bold">{t("Monthly budgets")}</h2><Link href="/budgets" className="inline-flex min-h-11 items-center font-bold underline">{t("Manage budgets")}</Link></div>
            <div className="grid gap-4 md:grid-cols-2">{data.budgets.map((budget) => <BudgetCard key={budget.id} budget={budget} locale={data.locale} language={language} />)}</div>
            {data.budgets.length === 0 && <p>{t("No monthly budget yet. Set a budget to track your spending.")}</p>}
          </section>
          <section className="mt-8">
            <div className="mb-4 flex items-center justify-between gap-3"><h2 className="font-display text-xl font-bold">{t("Savings goals")}</h2><Link href="/goals" className="inline-flex min-h-11 items-center font-bold underline">{t("Manage goals")}</Link></div>
            <div className="grid gap-4 md:grid-cols-3">{data.goals.map((goal) => <GoalCard key={goal.id} goal={goal} locale={data.locale} language={language} />)}</div>
            {data.goals.length === 0 && <p>{t("No active savings goals yet.")}</p>}
          </section>
        </>
      )}
    </main>
  );
}

function StatCard({
  label,
  minor,
  currency,
  locale,
  icon: Icon,
  tone,
}: {
  label: string;
  minor: string | null;
  currency: string;
  locale: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: string;
}) {
  return (
    <div className={`rounded-sm border-2 border-border p-4 shadow-md ${tone}`}>
      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide">
        <Icon className="size-4" aria-hidden />
        {label}
      </p>
      <p className="mt-1 text-2xl">
        {minor === null ? "N/A" : <MoneyText minor={minor} currency={currency} locale={locale} />}
      </p>
    </div>
  );
}

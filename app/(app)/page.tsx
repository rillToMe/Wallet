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

const PRESETS: PeriodPreset[] = ["this-month", "last-month", "last-30d"];

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const session = await getSession();
  const userId = session!.user.id;
  const params = await searchParams;
  const preset = PRESETS.includes(params.period as PeriodPreset)
    ? (params.period as PeriodPreset)
    : "this-month";

  const data = await getDashboardData(userId, preset);
  const netNegative = BigInt(data.net) < 0n;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 p-4 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold">Dashboard</h1>
        <PeriodSelector value={preset} />
      </div>

      {!data.hasAccounts ? (
        <div className="mt-8">
          <EmptyState
            icon={Wallet}
            title="Add your first wallet"
            description="Dompetin needs at least one account before it can show your financial picture."
            action={
              <Link
                href="/accounts"
                className="inline-flex h-11 items-center rounded-sm border-2 border-border bg-primary px-4 font-bold shadow-md"
              >
                Go to Accounts
              </Link>
            }
          />
        </div>
      ) : (
        <>
          <section className="mt-6 grid gap-4 lg:grid-cols-12">
            <div className="rounded-md border-[3px] border-border bg-primary p-5 shadow-lg lg:col-span-7">
              <p className="text-sm font-bold uppercase tracking-wide">Total balance</p>
              {data.balanceTotal !== null ? (
                <p className="mt-2 text-4xl md:text-5xl">
                  <MoneyText minor={data.balanceTotal} currency={data.baseCurrency} locale={data.locale} />
                </p>
              ) : (
                <div className="mt-2">
                  <p className="font-display text-3xl font-bold">N/A</p>
                  <p className="mt-1 text-sm font-medium">
                    Add an exchange rate in Settings to combine currencies.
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
                View accounts <ArrowUpRight className="size-4" aria-hidden />
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-3 lg:col-span-5 lg:grid-cols-1">
              <StatCard label={`Income · ${data.periodLabel}`} minor={data.income} currency={data.baseCurrency} locale={data.locale} icon={TrendingUp} tone="bg-accent" />
              <StatCard label={`Expenses · ${data.periodLabel}`} minor={data.expenses} currency={data.baseCurrency} locale={data.locale} icon={TrendingDown} tone="bg-secondary" />
              <StatCard label="Net cash flow" minor={data.net} currency={data.baseCurrency} locale={data.locale} icon={Scale} tone={netNegative ? "bg-danger" : "bg-success"} />
            </div>
          </section>

          <section className="mt-6 grid gap-4 lg:grid-cols-12">
            <div className="rounded-sm border-2 border-border bg-surface p-5 shadow-md lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold">Spending by category</h2>
                <span className="text-xs text-muted-foreground">{data.periodLabel}</span>
              </div>
              {data.categories.length === 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">
                  No expenses in this period yet.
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
                            {c.name}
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

            <div className="rounded-sm border-2 border-border bg-surface p-5 shadow-md lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold">Recent transactions</h2>
                <Link href="/transactions" className="inline-flex items-center gap-1 text-sm font-bold underline decoration-2">
                  All <ArrowUpRight className="size-4" aria-hidden />
                </Link>
              </div>
              {data.recent.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    icon={ArrowLeftRight}
                    title="Nothing recorded yet"
                    description="Record your first expense — it takes seconds."
                    action={<AddTransactionButton />}
                  />
                </div>
              ) : (
                <ul className="mt-3 divide-y-2 divide-border">
                  {data.recent.map((t) => (
                    <li key={t.id} className="py-2.5">
                      <TransactionRow transaction={t} locale={data.locale} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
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
  minor: string;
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
        <MoneyText minor={minor} currency={currency} locale={locale} />
      </p>
    </div>
  );
}
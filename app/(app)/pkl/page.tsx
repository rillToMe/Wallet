import Link from "next/link";
import { requireUserId } from "@/lib/auth/session";
import { getPklData } from "@/lib/services/pkl";
import { getLanguage } from "@/lib/i18n/server";
import { enumLabel, getTranslator, isMessageKey } from "@/lib/i18n";
import { PklCard } from "@/components/pkl/pkl-card";
import { MoneyText } from "@/components/ui/money-text";

export const instant = false;

export default async function PklPage() {
  const language = await getLanguage();
  const t = getTranslator(language);
  const data = await getPklData(await requireUserId());
  const baselineSource = data.baselineSource && isMessageKey(data.baselineSource) ? t(data.baselineSource) : t("Not enough data yet");
  const figures = [
    { label: t("Total balance"), value: data.totalBalance, formula: t("Sum of initial balances plus the ledger for active accounts, converted using your stored manual rates.") },
    { label: t("Reserved for active goals"), value: data.reservedFunds, formula: t("Sum of contributions minus withdrawals for active savings goals. Completed and archived goals do not reserve money.") },
    { label: t("Emergency fund"), value: data.emergencyFund, formula: t("Your logical emergency reservation from Settings, converted from its saved currency. It does not move money.") },
    { label: t("Upcoming bills"), value: data.upcomingBills, formula: t("Zero in MVP. Bill tracking and automatic deductions arrive with the bills feature.") },
    { label: t("Available money"), value: data.available, formula: t("Total balance − active goal reservations − emergency fund − upcoming bills. A negative result is preserved.") },
    { label: t("Daily limit"), value: data.dailyLimit, formula: t("Available money, floored at zero, divided by days to your next income. Fractions of a minor currency unit are discarded.") },
    { label: t("Spent today"), value: data.spentToday, formula: t("Today's expenses minus refunds across active accounts. Income and transfers are excluded.") },
    { label: t("Safe to spend today"), value: data.safeToSpendToday, formula: t("Daily limit − today's spending, floored at zero. Today's spending is subtracted from today's allowance as a conservative safeguard.") },
    { label: t("Average daily spend"), value: data.baseline, formula: t("Baseline: {source}. Uses seven full days excluding today when history permits, then the thirty-day fallback, then your saved daily baseline.", { source: baselineSource }) },
  ];
  return <main className="mx-auto w-full max-w-5xl p-4 md:p-8">
    <div className="flex flex-wrap items-center justify-between gap-4"><h1 className="font-display text-3xl font-bold">{t("Survival mode")}</h1><Link className="inline-flex min-h-11 items-center font-bold underline" href="/settings#pkl">{t("Survival mode settings")}</Link></div>
    <p className="mb-6 mt-2 text-sm">{t("Your money situation: {mode}. Calculated for {date} in your timezone. Expected income is informational until recorded as a transaction.", { mode: enumLabel(data.survivalMode, t), date: data.today })}</p>
    <PklCard data={data} language={language} />
    {data.overReserved && <p role="alert" className="mt-4 flex gap-2 rounded-sm border-2 border-danger bg-surface p-4 font-bold">{t("Warning: active goals reserve more money than your balance.")}</p>}
    <section className="mt-6 rounded-sm border-2 border-border bg-surface p-4 shadow-md">
      <h2 className="font-display text-xl font-bold">{t("Money runway estimate")}</h2>
      <p className="mt-3 font-display text-3xl font-bold">{data.runway === null ? t(data.available === null ? "N/A - add exchange rates" : "Not enough data yet") : data.runway === "infinite" ? t("∞ / no recent spending") : t("{count} days", { count: data.runway })}</p>
      <p className="mt-2 text-sm">{t("Projected depletion")}: {data.projectedDepletionDate ?? "-"}</p>
      <details className="mt-3"><summary className="flex min-h-11 cursor-pointer items-center font-bold">{t("How runway is calculated")}</summary><p className="text-sm">{t("Available money, floored at zero, divided by the daily spending baseline. A zero baseline means no recent spending. This is an estimate.")}</p></details>
      <details><summary className="flex min-h-11 cursor-pointer items-center font-bold">{t("Days remaining")}: {data.daysRemaining ?? t("Set an income date")}</summary><p className="text-sm">{t("Calendar days from {today} to {date}, with a minimum of one on income day. Past dates are treated as unset.", { today: data.today, date: data.nextIncomeDate ?? t("your next income date") })}</p></details>
    </section>
    <h2 className="mt-8 font-display text-xl font-bold">{t("Where the numbers come from")}</h2>
    <div className="mt-4 divide-y-2 divide-border rounded-sm border-2 border-border bg-surface px-4">{figures.map((figure) => <details key={figure.label} className="py-2"><summary className="flex min-h-11 cursor-pointer flex-wrap items-center justify-between gap-2 font-bold"><span>{figure.label}</span><MoneyText minor={figure.value} currency={data.currency} locale={data.locale} /></summary><p className="py-2 text-sm">{figure.formula}</p></details>)}</div>
  </main>;
}

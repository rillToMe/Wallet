import Link from "next/link";
import { ArrowDown, ArrowUpRight, CalendarDays, CircleCheck, LifeBuoy, PiggyBank, Target, Utensils } from "lucide-react";
import { DynamicIcon } from "@/lib/icons";
import { getTranslator, type Language } from "@/lib/i18n";
import { LANDING_DEMO } from "@/lib/landing/demo";
import { MoneyText } from "@/components/ui/money-text";
import { StatusChip } from "@/components/ui/status-chip";

function DemoMoney({ minor, className = "" }: { minor: bigint | null; className?: string }) {
  return <MoneyText minor={minor} currency={LANDING_DEMO.currency} locale={LANDING_DEMO.locale} className={className} />;
}

export function PklPreview({ language }: { language: Language }) {
  const t = getTranslator(language);
  const { pkl, input } = LANDING_DEMO;

  return (
    <div id="pkl-preview" className="min-w-0 lg:pl-4">
      <div className="rounded-md border-[3px] border-border bg-primary text-primary-foreground shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-border px-5 py-4">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold">
            <LifeBuoy className="size-6 shrink-0" aria-hidden />
            {t("Survival mode")}
          </h2>
          <span className="text-xs font-bold uppercase tracking-wide">{t("Sample calculation")}</span>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-sm font-bold">{t("Safe to spend today")}</p>
          <p className="mt-2 text-4xl leading-tight sm:text-5xl"><DemoMoney minor={pkl.safeToSpendToday} /></p>
          <div className="mt-4"><StatusChip status={pkl.status} language={language} /></div>
          <dl className="mt-6 divide-y-2 divide-border border-y-2 border-border">
            <div className="flex flex-wrap items-center justify-between gap-2 py-3">
              <dt className="text-sm">{t("Daily limit")}</dt>
              <dd className="text-xl"><DemoMoney minor={pkl.dailyLimit} /></dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 py-3">
              <dt className="text-sm">{t("Spent today")}</dt>
              <dd className="text-xl"><DemoMoney minor={input.spentToday} /></dd>
            </div>
          </dl>
          <p className="mt-4 flex items-center gap-2 text-sm font-medium">
            <CalendarDays className="size-5 shrink-0" aria-hidden />
            {t("{count} days to income", { count: pkl.daysRemaining ?? 0 })}
          </p>
        </div>
        <Link href="#cara-kerja" className="flex min-h-13 items-center justify-between gap-4 rounded-b-sm border-t-2 border-border bg-surface px-5 py-3 font-bold text-foreground underline decoration-2 underline-offset-4 hover:bg-muted">
          {t("Where does this number come from?")}
          <ArrowUpRight className="size-5 shrink-0" aria-hidden />
        </Link>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">{t("Illustrative data. Your limit follows your own records.")}</p>
    </div>
  );
}

export function CalculationPreview({ language }: { language: Language }) {
  const t = getTranslator(language);
  const { input, pkl } = LANDING_DEMO;
  const lines = [
    { label: t("Total balance"), minor: input.totalBalance },
    { label: t("Reserved savings"), minor: input.reservedFunds },
    { label: t("Emergency fund"), minor: input.emergencyFund },
  ];

  return (
    <div className="rounded-sm border-2 border-border bg-surface p-5 text-foreground shadow-md sm:p-6">
      <p className="flex items-center gap-2 text-sm font-bold"><LifeBuoy className="size-5" aria-hidden />{t("Sample calculation")}</p>
      <dl className="mt-5 divide-y-2 divide-border">
        {lines.map((line) => (
          <div key={line.label} className="flex flex-wrap justify-between gap-2 py-3 first:pt-0">
            <dt className="text-sm">{line.label}</dt>
            <dd><DemoMoney minor={line.minor} /></dd>
          </div>
        ))}
        <div className="flex flex-wrap justify-between gap-2 py-3 font-bold">
          <dt>{t("Available money")}</dt>
          <dd><DemoMoney minor={pkl.available} /></dd>
        </div>
      </dl>
      <p className="flex items-center justify-center gap-2 py-3 text-sm font-medium">
        <ArrowDown className="size-5" aria-hidden />
        {t("Spread across {count} days until income", { count: pkl.daysRemaining ?? 0 })}
      </p>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-border pt-4">
        <p className="font-bold">{t("Daily limit")}</p>
        <p className="text-2xl"><DemoMoney minor={pkl.dailyLimit} /></p>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">{t("Today's recorded spending is then subtracted to show what is still safe to spend.")}</p>
    </div>
  );
}

export function WalletPreview({ language }: { language: Language }) {
  const t = getTranslator(language);
  return (
    <div className="rounded-sm border-2 border-border bg-surface text-foreground shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-border bg-muted px-5 py-4">
        <h3 className="font-display text-xl font-bold">{t("Your money, together.")}</h3>
        <span className="text-xs font-medium">{t("Sample data")}</span>
      </div>
      <ul className="divide-y-2 divide-border">
        {LANDING_DEMO.wallets.map((wallet) => (
          <li key={wallet.name} className="flex items-center gap-3 px-5 py-4">
            <span className={`flex size-11 shrink-0 items-center justify-center rounded-sm border-2 border-border ${wallet.tone}`}>
              <DynamicIcon name={wallet.icon} className="size-5" />
            </span>
            <span className="min-w-0 flex-1 font-medium">{t(wallet.name)}</span>
            <span className="text-lg"><DemoMoney minor={wallet.minor} /></span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-border px-5 py-4 font-bold">
        <span>{t("Total balance")}</span><span className="text-2xl"><DemoMoney minor={LANDING_DEMO.input.totalBalance} /></span>
      </div>
    </div>
  );
}

export function BudgetPreview({ language }: { language: Language }) {
  const t = getTranslator(language);
  const { budget } = LANDING_DEMO;
  return (
    <div className="mt-8 border-t-2 border-border pt-5">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 font-bold"><Utensils className="size-5" aria-hidden />{t("Food & drinks")}</p>
        <span className="text-xs">{t("Sample data")}</span>
      </div>
      <p className="mt-3 text-2xl"><DemoMoney minor={budget.spent} /><span className="text-base font-medium"> / <DemoMoney minor={budget.amount} /></span></p>
      <div role="meter" aria-label={t("Food budget used")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={budget.fill} className="mt-4 h-6 border-2 border-border bg-surface">
        <div className="h-full border-r-2 border-border bg-success" style={{ width: `${budget.fill}%` }} />
      </div>
      <p className="mt-3 flex items-center gap-2 text-sm font-medium"><CircleCheck className="size-4 shrink-0" aria-hidden /><span>{t("Left in this budget")}: <DemoMoney minor={budget.remaining} /></span></p>
    </div>
  );
}

export function GoalPreview({ language }: { language: Language }) {
  const t = getTranslator(language);
  const { goal } = LANDING_DEMO;
  return (
    <div className="mt-8 border-t-2 border-border pt-5">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 font-bold"><Target className="size-5" aria-hidden />{t("A course for the future")}</p>
        <span className="text-xs">{t("Sample data")}</span>
      </div>
      <p className="mt-3 text-2xl"><DemoMoney minor={goal.current} /><span className="text-base font-medium"> / <DemoMoney minor={goal.target} /></span></p>
      <div role="meter" aria-label={t("Savings goal progress")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={goal.fill} className="mt-4 h-6 border-2 border-border bg-surface">
        <div className="h-full border-r-2 border-border bg-primary" style={{ width: `${goal.fill}%` }} />
      </div>
      <p className="mt-3 flex items-center gap-2 text-sm font-medium"><PiggyBank className="size-4 shrink-0" aria-hidden />{t("Reserved in your daily-limit calculation.")}</p>
    </div>
  );
}

import Link from "next/link";
import { requireUserId } from "@/lib/auth/session";
import { getBudgetPage } from "@/lib/services/budgets";
import { moneyInputValue } from "@/lib/domain/money";
import { formatMoneyInput } from "@/lib/money-input";
import { getLanguage } from "@/lib/i18n/server";
import { getTranslator } from "@/lib/i18n";
import { ActionForm, ConfirmAction } from "@/components/ui/action-form";
import { Field, FieldGroup, MoneyField } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { BudgetCard } from "@/components/budgets/budget-card";
import { saveBudgetAction, deleteBudgetAction } from "./actions";

export const instant = false;

export default async function BudgetsPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const language = await getLanguage();
  const t = getTranslator(language);
  const params = await searchParams;
  const data = await getBudgetPage(await requireUserId(), /^(20\d{2}|21\d{2})-(0[1-9]|1[0-2])$/.test(params.month ?? "") ? params.month : undefined);
  return <main className="mx-auto w-full max-w-6xl p-4 md:p-8">
    <h1 className="font-display text-3xl font-bold">{t("Budgets")}</h1>
    <p className="mt-2 text-sm">{t("Monthly budgets do not roll over. Spending is derived from expenses, net of refunds.")}</p>
    <form className="mt-6 flex flex-wrap items-end gap-3"><Field label={t("Month")} name="month" type="month" defaultValue={data.month} required /><Button type="submit" variant="secondary">{t("View month")}</Button></form>
    <details className="mt-6 rounded-sm border-2 border-border bg-surface p-4 shadow-md" open={data.budgets.length === 0}>
      <summary className="flex min-h-11 cursor-pointer items-center font-display text-xl font-bold">{t("Set a monthly budget")}</summary>
      <div className="mt-4"><ActionForm action={saveBudgetAction.bind(null, null)} label={t("Create budget")} reset>
        <input type="hidden" name="month" value={data.month} />
        <MoneyField label={t("Amount ({currency})", { currency: data.user.baseCurrency })} name="amount" locale={data.user.locale} placeholder={t("e.g. {value}", { value: formatMoneyInput(data.user.baseCurrency === "USD" ? "100.00" : "1000000", data.user.locale) })} required />
        <FieldGroup label={t("Category")}><Select name="categoryId"><option value="">{t("Overall monthly budget")}</option>{data.categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</Select></FieldGroup>
      </ActionForm></div>
    </details>
    {data.budgets.length === 0 && <p className="mt-6">{t("No budgets for this month. Set an overall budget or choose an expense category.")}</p>}
    <div className="mt-6 grid gap-4 md:grid-cols-2">{data.budgets.map((budget) => <BudgetCard key={budget.id} budget={budget} locale={data.user.locale} language={language}>
      <details className="mt-4"><summary className="flex min-h-11 cursor-pointer items-center font-bold">{t("Edit budget")}</summary><ActionForm action={saveBudgetAction.bind(null, budget.id)}>
        <input type="hidden" name="month" value={budget.month} /><input type="hidden" name="categoryId" value={budget.categoryId ?? ""} />
        <MoneyField label={t("Amount ({currency})", { currency: budget.currency })} name="amount" locale={data.user.locale} placeholder={t("e.g. {value}", { value: formatMoneyInput(budget.currency === "USD" ? "100.00" : "1000000", data.user.locale) })} required defaultValue={moneyInputValue(BigInt(budget.amountMinor), budget.currency)} />
      </ActionForm></details>
      <div className="mt-4"><ConfirmAction action={deleteBudgetAction.bind(null, budget.id)} label={t("Delete budget")} description={t("Delete this budget permanently? Your transactions will be preserved.")} /></div>
    </BudgetCard>)}</div>
    <Link className="mt-6 inline-flex min-h-11 items-center font-bold underline" href="/settings">{t("Manage currencies and preferences")}</Link>
  </main>;
}

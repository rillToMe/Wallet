import Link from "next/link";
import { Settings2, LifeBuoy, Tags, ArrowLeftRight, Trash2 } from "lucide-react";
import { requireUserId } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { moneyInputValue } from "@/lib/domain/money";
import { formatMoneyInput } from "@/lib/money-input";
import { todayInTimezone } from "@/lib/domain/dates";
import { BUDGET_THRESHOLDS } from "@/lib/domain/budgets/constants";
import { ActionForm } from "@/components/ui/action-form";
import { Field, FieldGroup, MoneyField } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { SettingsMenu, SettingsSection } from "@/components/settings/settings-menu";
import { deleteUserAction, savePklSettingsAction, savePreferencesAction, saveRateAction } from "./actions";
import { getTranslations } from "@/lib/i18n/server";
import { LanguageSelect } from "@/components/i18n/language-select";
import { SURVIVAL_MODES } from "@/lib/validation/schemas";
import { enumLabel } from "@/lib/i18n";

export const instant = false;

export default async function SettingsPage() {
  const t = await getTranslations();
  const userId = await requireUserId();
  const [user, accounts, rates] = await Promise.all([prisma.user.findUniqueOrThrow({ where: { id: userId } }), prisma.account.findMany({ where: { userId, archivedAt: null }, orderBy: { createdAt: "asc" } }), prisma.fxRate.findMany({ where: { userId }, orderBy: { asOfDate: "desc" } })]);
  const pklMoney = (amount: bigint | null) => amount === null ? "" : moneyInputValue(amount, user.pklCurrency);
  return (
    <main className="mx-auto w-full max-w-4xl p-4 md:p-8">
      <h1 className="font-display text-3xl font-bold">{t("Settings")}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{t("Choose a section to view and update its settings.")}</p>
      <SettingsMenu>
        <SettingsSection id="preferences" title={t("App preferences")} description={t("Appearance, currencies and display formats.")} icon={<Settings2 className="size-5" aria-hidden />}>
          <div className="mb-4"><LanguageSelect /><p className="mt-2 text-sm text-muted-foreground">{t("Language does not change your number format, currency or timezone.")}</p></div>
          <ActionForm action={savePreferencesAction}>
            <FieldGroup label={t("Reporting currency")}>
              <Select name="baseCurrency" defaultValue={user.baseCurrency}><option>IDR</option><option>USD</option></Select>
            </FieldGroup>
            <p className="text-sm">{t("Changing reporting currency preserves saved amounts and currencies for budgets, goals and survival calculations. Add exchange rates and review these settings.")}</p>
            <FieldGroup label={t("Number and date locale")}>
              <Select name="locale" defaultValue={user.locale}>
                <option value="id-ID">{t("Indonesia (id-ID)")}</option>
                <option value="en-US">{t("United States (en-US)")}</option>
              </Select>
            </FieldGroup>
            <Field label={t("Timezone (IANA)")} name="timezone" required maxLength={64} defaultValue={user.timezone} />
            <FieldGroup label={t("Week starts on")}>
              <Select name="weekStart" defaultValue={user.weekStart}>
                <option value="MONDAY">{t("Monday")}</option><option value="SUNDAY">{t("Sunday")}</option>
              </Select>
            </FieldGroup>
            <FieldGroup label={t("Date format")}>
              <Select name="dateFormat" defaultValue={user.dateFormat}><option>dd/MM/yyyy</option><option>MM/dd/yyyy</option><option>yyyy-MM-dd</option></Select>
            </FieldGroup>
            <FieldGroup label={t("Theme")}>
              <Select name="theme" defaultValue={user.theme}><option value="LIGHT">{t("Light")}</option><option value="DARK">{t("Dark")}</option></Select>
            </FieldGroup>
            <FieldGroup label={t("Default account")}>
              <Select name="defaultAccountId" defaultValue={user.defaultAccountId ?? ""} required={accounts.length > 0}>
                <option value="">{t("No default account")}</option>
                {accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
              </Select>
            </FieldGroup>
          </ActionForm>
        </SettingsSection>
        <SettingsSection id="pkl" title={t("Survival mode settings")} description={t("Choose your money situation, income schedule, emergency funds and daily spending.")} icon={<LifeBuoy className="size-5" aria-hidden />}>
          <p className="mb-4 text-sm">{t("Amounts below are stored in {currency}. Reporting currency changes never re-denominate these reservations. Expected income does not affect your balance.", { currency: user.pklCurrency })}</p>
          <ActionForm action={savePklSettingsAction}>
            <FieldGroup label={t("Your money situation")}>
              <Select name="survivalMode" defaultValue={user.survivalMode}>
                {SURVIVAL_MODES.map((mode) => <option key={mode} value={mode}>{enumLabel(mode, t)}</option>)}
              </Select>
              <p className="text-sm text-muted-foreground">{t("This changes labels only. Your daily limit and runway use the same calculation in every mode.")}</p>
            </FieldGroup>
            <Field label={t("Next income date")} name="nextIncomeDate" type="date" defaultValue={user.nextIncomeDate?.toISOString().slice(0, 10) ?? ""} />
            <MoneyField label={t("Expected income ({currency}, optional)", { currency: user.pklCurrency })} name="expectedIncome" locale={user.locale} placeholder={t("e.g. {value}", { value: formatMoneyInput(user.pklCurrency === "USD" ? "250.00" : "2500000", user.locale) })} defaultValue={pklMoney(user.expectedIncomeMinor)} />
            <MoneyField label={t("Emergency reservation ({currency})", { currency: user.pklCurrency })} name="emergencyFund" locale={user.locale} placeholder={t("e.g. {value}", { value: formatMoneyInput(user.pklCurrency === "USD" ? "50.00" : "500000", user.locale) })} required defaultValue={pklMoney(user.emergencyFundMinor)} />
            <MoneyField label={t("Daily spending baseline ({currency}, optional)", { currency: user.pklCurrency })} name="dailyBaseline" locale={user.locale} placeholder={t("e.g. {value}", { value: formatMoneyInput(user.pklCurrency === "USD" ? "5.00" : "50000", user.locale) })} defaultValue={pklMoney(user.dailyBaselineMinor)} />
          </ActionForm>
        </SettingsSection>
        <SettingsSection id="categories" title={t("Categories and budget thresholds")} description={t("Manage categories and view budget warning levels.")} icon={<Tags className="size-5" aria-hidden />}>
          <Link className="inline-flex min-h-11 items-center font-bold underline" href="/settings/categories">{t("Manage income and expense categories")}</Link>
          <p className="mt-3 text-sm">{t("Budget warnings: {warning}% warning, {high}% high, {over}% over. Thresholds are fixed for MVP.", { warning: BUDGET_THRESHOLDS.warning, high: BUDGET_THRESHOLDS.high, over: BUDGET_THRESHOLDS.over })}</p>
        </SettingsSection>
        <SettingsSection id="rates" title={t("Manual exchange rates")} description={t("Add conversion rates for your currencies.")} icon={<ArrowLeftRight className="size-5" aria-hidden />}>
          <p className="mb-4 text-sm">{t("Enter major-unit rates, such as how many IDR equal 1 USD. The latest saved rate is used; its inverse is derived automatically.")}</p>
          <ActionForm action={saveRateAction} label={t("Save exchange rate")}>
            <FieldGroup label={t("From currency")}>
              <Select name="fromCurrency" defaultValue="USD"><option>USD</option><option>IDR</option></Select>
            </FieldGroup>
            <FieldGroup label={t("To currency")}>
              <Select name="toCurrency" defaultValue="IDR"><option>IDR</option><option>USD</option></Select>
            </FieldGroup>
            <MoneyField label={t("1 source unit equals")} name="rate" locale={user.locale} placeholder={t("Enter the exchange rate")} required />
            <Field label={t("As-of date")} name="asOfDate" type="date" required defaultValue={todayInTimezone(user.timezone).toISOString().slice(0, 10)} />
          </ActionForm>
          <ul className="mt-4 divide-y-2 divide-border">
            {rates.map((rate) => <li key={rate.id} className="break-words py-2 text-sm">1 {rate.fromCurrency} = <span className="font-display font-bold tabular-nums">{formatMoneyInput(rate.rate.toFixed(10), user.locale)}</span> {rate.toCurrency} · {rate.asOfDate.toISOString().slice(0, 10)}</li>)}
          </ul>
          {rates.length === 0 && <p className="mt-4 text-sm">{t("No rates saved. Mixed-currency totals will show N/A.")}</p>}
        </SettingsSection>
        <SettingsSection id="delete-account" title={t("Delete user account")} description={t("Permanently delete your profile and financial data.")} icon={<Trash2 className="size-5" aria-hidden />} danger>
          <p className="mb-4 text-sm">{t("Permanently delete your profile, sessions and all financial data.")}</p>
          <ActionForm action={deleteUserAction} label={t("Delete my account permanently")} danger>
            <Field label={t("Type DELETE to confirm")} name="confirmation" placeholder="DELETE" required pattern="DELETE" autoComplete="off" />
            <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" required />{t("I understand this permanently deletes all my data.")}</label>
          </ActionForm>
        </SettingsSection>
      </SettingsMenu>
    </main>
  );
}

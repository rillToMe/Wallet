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

export const instant = false;

export default async function SettingsPage() {
  const userId = await requireUserId();
  const [user, accounts, rates] = await Promise.all([prisma.user.findUniqueOrThrow({ where: { id: userId } }), prisma.account.findMany({ where: { userId, archivedAt: null }, orderBy: { createdAt: "asc" } }), prisma.fxRate.findMany({ where: { userId }, orderBy: { asOfDate: "desc" } })]);
  const pklMoney = (amount: bigint | null) => amount === null ? "" : moneyInputValue(amount, user.pklCurrency);
  return (
    <main className="mx-auto w-full max-w-4xl p-4 md:p-8">
      <h1 className="font-display text-3xl font-bold">Settings</h1>
      <p className="mt-2 text-sm text-muted-foreground">Choose a section to view and update its settings.</p>
      <SettingsMenu>
        <SettingsSection id="preferences" title="App preferences" description="Appearance, currencies and display formats." icon={<Settings2 className="size-5" aria-hidden />}>
          <ActionForm action={savePreferencesAction}>
            <FieldGroup label="Reporting currency">
              <Select name="baseCurrency" defaultValue={user.baseCurrency}><option>IDR</option><option>USD</option></Select>
            </FieldGroup>
            <p className="text-sm">Changing reporting currency preserves saved amounts and currencies for budgets, goals and PKL reservations. Add exchange rates and review these settings.</p>
            <FieldGroup label="Number and date locale">
              <Select name="locale" defaultValue={user.locale}>
                <option value="id-ID">Indonesia (id-ID)</option>
                <option value="en-US">United States (en-US)</option>
              </Select>
            </FieldGroup>
            <Field label="Timezone (IANA)" name="timezone" required maxLength={64} defaultValue={user.timezone} />
            <FieldGroup label="Week starts on">
              <Select name="weekStart" defaultValue={user.weekStart}>
                <option value="MONDAY">Monday</option><option value="SUNDAY">Sunday</option>
              </Select>
            </FieldGroup>
            <FieldGroup label="Date format">
              <Select name="dateFormat" defaultValue={user.dateFormat}><option>dd/MM/yyyy</option><option>MM/dd/yyyy</option><option>yyyy-MM-dd</option></Select>
            </FieldGroup>
            <FieldGroup label="Theme">
              <Select name="theme" defaultValue={user.theme}><option value="LIGHT">Light</option><option value="DARK">Dark</option></Select>
            </FieldGroup>
            <FieldGroup label="Default account">
              <Select name="defaultAccountId" defaultValue={user.defaultAccountId ?? ""} required={accounts.length > 0}>
                <option value="">No default account</option>
                {accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
              </Select>
            </FieldGroup>
          </ActionForm>
        </SettingsSection>
        <SettingsSection id="pkl" title="PKL settings" description="Income schedule, emergency funds and daily spending." icon={<LifeBuoy className="size-5" aria-hidden />}>
          <p className="mb-4 text-sm">Amounts below are stored in {user.pklCurrency}. Reporting currency changes never re-denominate these reservations. Expected income does not affect your balance.</p>
          <ActionForm action={savePklSettingsAction}>
            <Field label="Next income date" name="nextIncomeDate" type="date" defaultValue={user.nextIncomeDate?.toISOString().slice(0, 10) ?? ""} />
            <MoneyField label={`Expected income (${user.pklCurrency}, optional)`} name="expectedIncome" locale={user.locale} placeholder={`e.g. ${formatMoneyInput(user.pklCurrency === "USD" ? "250.00" : "2500000", user.locale)}`} defaultValue={pklMoney(user.expectedIncomeMinor)} />
            <MoneyField label={`Emergency reservation (${user.pklCurrency})`} name="emergencyFund" locale={user.locale} placeholder={`e.g. ${formatMoneyInput(user.pklCurrency === "USD" ? "50.00" : "500000", user.locale)}`} required defaultValue={pklMoney(user.emergencyFundMinor)} />
            <MoneyField label={`Daily spending baseline (${user.pklCurrency}, optional)`} name="dailyBaseline" locale={user.locale} placeholder={`e.g. ${formatMoneyInput(user.pklCurrency === "USD" ? "5.00" : "50000", user.locale)}`} defaultValue={pklMoney(user.dailyBaselineMinor)} />
          </ActionForm>
        </SettingsSection>
        <SettingsSection id="categories" title="Categories and budget thresholds" description="Manage categories and view budget warning levels." icon={<Tags className="size-5" aria-hidden />}>
          <Link className="inline-flex min-h-11 items-center font-bold underline" href="/settings/categories">Manage income and expense categories</Link>
          <p className="mt-3 text-sm">Budget warnings: {BUDGET_THRESHOLDS.warning.toString()}% warning, {BUDGET_THRESHOLDS.high.toString()}% high, {BUDGET_THRESHOLDS.over.toString()}% over. Thresholds are fixed for MVP.</p>
        </SettingsSection>
        <SettingsSection id="rates" title="Manual exchange rates" description="Add conversion rates for your currencies." icon={<ArrowLeftRight className="size-5" aria-hidden />}>
          <p className="mb-4 text-sm">Enter major-unit rates, such as how many IDR equal 1 USD. The latest saved rate is used; its inverse is derived automatically.</p>
          <ActionForm action={saveRateAction} label="Save exchange rate">
            <FieldGroup label="From currency">
              <Select name="fromCurrency" defaultValue="USD"><option>USD</option><option>IDR</option></Select>
            </FieldGroup>
            <FieldGroup label="To currency">
              <Select name="toCurrency" defaultValue="IDR"><option>IDR</option><option>USD</option></Select>
            </FieldGroup>
            <MoneyField label="1 source unit equals" name="rate" locale={user.locale} placeholder="Enter the exchange rate" required />
            <Field label="As-of date" name="asOfDate" type="date" required defaultValue={todayInTimezone(user.timezone).toISOString().slice(0, 10)} />
          </ActionForm>
          <ul className="mt-4 divide-y-2 divide-border">
            {rates.map((rate) => <li key={rate.id} className="break-words py-2 text-sm">1 {rate.fromCurrency} = <span className="font-display font-bold tabular-nums">{formatMoneyInput(rate.rate.toFixed(10), user.locale)}</span> {rate.toCurrency} · {rate.asOfDate.toISOString().slice(0, 10)}</li>)}
          </ul>
          {rates.length === 0 && <p className="mt-4 text-sm">No rates saved. Mixed-currency totals will show N/A.</p>}
        </SettingsSection>
        <SettingsSection id="delete-account" title="Delete user account" description="Permanently delete your profile and financial data." icon={<Trash2 className="size-5" aria-hidden />} danger>
          <p className="mb-4 text-sm">Permanently delete your profile, sessions and all financial data.</p>
          <ActionForm action={deleteUserAction} label="Delete my account permanently" danger>
            <Field label="Type DELETE to confirm" name="confirmation" placeholder="DELETE" required pattern="DELETE" autoComplete="off" />
            <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" required />I understand this permanently deletes all my data.</label>
          </ActionForm>
        </SettingsSection>
      </SettingsMenu>
    </main>
  );
}

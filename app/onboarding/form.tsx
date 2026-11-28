"use client";

import { useState, type FormEvent } from "react";
import { CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { completeOnboardingAction } from "./actions";
import { useI18n } from "@/components/i18n/language-provider";
import { LanguageSelect } from "@/components/i18n/language-select";
import type { Language } from "@/lib/i18n";

const TIMEZONES = [
  "Asia/Jakarta",
  "Asia/Makassar",
  "Asia/Jayapura",
  "Asia/Singapore",
  "UTC",
  "America/New_York",
  "Europe/London",
];

export function OnboardingForm({
  defaultCurrency,
  defaultTimezone,
  locale,
}: {
  defaultCurrency: string;
  defaultTimezone: string;
  locale: string;
}) {
  const { language, t } = useI18n();
  const [baseCurrency, setBaseCurrency] = useState(defaultCurrency);
  const [timezone, setTimezone] = useState(defaultTimezone);
  const [name, setName] = useState("");
  const [type, setType] = useState("CASH");
  const [initialBalance, setInitialBalance] = useState("");
  const [error, setError] = useState<{ text: string; language: Language } | null>(null);
  const [pending, setPending] = useState(false);
  const [nextIncomeDate, setNextIncomeDate] = useState("");
  const [expectedIncome, setExpectedIncome] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (pending) return;
    setError(null);
    setPending(true);
    try {
      const result = await completeOnboardingAction({
        baseCurrency,
        timezone,
        account: { name, type, currency: baseCurrency, initialBalance: initialBalance || "0" },
        nextIncomeDate: nextIncomeDate || null,
        expectedIncome: expectedIncome || null,
      });
      if (result && !result.ok) {
        setError({ text: result.error, language });
        setPending(false);
      }
    } catch {
      setError({ text: t("Request failed. Your changes were not confirmed. Please try again."), language });
      setPending(false);
    }
  }

  return (
    <Card>
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <LanguageSelect />
        {error?.language === language && (
          <p role="alert" className="flex items-start gap-2 rounded-sm border-2 border-danger p-3 text-sm font-medium">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            {error.text}
          </p>
        )}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ob-currency">{t("Base currency")}</Label>
            <Select id="ob-currency" value={baseCurrency} onChange={(e) => setBaseCurrency(e.target.value)}>
              <option value="IDR">{t("IDR - Rupiah")}</option>
              <option value="USD">{t("USD - Dollar")}</option>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ob-timezone">{t("Timezone")}</Label>
            <Select id="ob-timezone" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="ob-account-name">{t("First wallet name")}</Label>
          <Input
            id="ob-account-name"
            required
            maxLength={80}
            placeholder={t("e.g. Cash, BCA, GoPay")}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ob-account-type">{t("Type")}</Label>
            <Select id="ob-account-type" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="CASH">{t("Cash")}</option>
              <option value="BANK">{t("Bank")}</option>
              <option value="EWALLET">{t("E-wallet")}</option>
              <option value="SAVINGS">{t("Savings")}</option>
              <option value="OTHER">{t("Other")}</option>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ob-balance">{t("Current balance")}</Label>
            <MoneyInput
              id="ob-balance"
              locale={locale}
              required
              placeholder="0"
              value={initialBalance}
              onValueChange={setInitialBalance}
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="ob-income-date">{t("Next income date (optional)")}</Label>
          <Input
            id="ob-income-date"
            type="date"
            aria-describedby="ob-income-date-help"
            value={nextIncomeDate}
            onChange={(event) => setNextIncomeDate(event.target.value)}
          />
          <p id="ob-income-date-help" className="text-sm text-muted-foreground">
            {t("Used to calculate your daily spending limit until your next income arrives.")}
          </p>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="ob-expected-income">{t("Expected income (optional)")}</Label>
          <MoneyInput
            id="ob-expected-income"
            locale={locale}
            aria-describedby="ob-expected-income-help"
            value={expectedIncome}
            onValueChange={setExpectedIncome}
          />
          <p id="ob-expected-income-help" className="text-sm text-muted-foreground">
            {t("Your next salary or allowance amount. For reference only; it does not change your balance or daily limit. Record an income transaction when the money arrives.")}
          </p>
        </div>
        <Button type="submit" loading={pending} className="w-full">{t("Start tracking")}</Button>
      </form>
    </Card>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import { CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { completeOnboardingAction } from "./actions";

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
}: {
  defaultCurrency: string;
  defaultTimezone: string;
}) {
  const [baseCurrency, setBaseCurrency] = useState(defaultCurrency);
  const [timezone, setTimezone] = useState(defaultTimezone);
  const [name, setName] = useState("");
  const [type, setType] = useState("CASH");
  const [initialBalance, setInitialBalance] = useState("0");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (pending) return;
    setError(null);
    setPending(true);
    const result = await completeOnboardingAction({
      baseCurrency,
      timezone,
      account: { name, type, currency: baseCurrency, initialBalance },
    });
    if (result && !result.ok) {
      setError(result.error);
      setPending(false);
    }
  }

  return (
    <Card>
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        {error && (
          <p role="alert" className="flex items-start gap-2 rounded-sm border-2 border-danger p-3 text-sm font-medium">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            {error}
          </p>
        )}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ob-currency">Base currency</Label>
            <Select id="ob-currency" value={baseCurrency} onChange={(e) => setBaseCurrency(e.target.value)}>
              <option value="IDR">IDR — Rupiah</option>
              <option value="USD">USD — Dollar</option>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ob-timezone">Timezone</Label>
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
          <Label htmlFor="ob-account-name">First wallet name</Label>
          <Input
            id="ob-account-name"
            required
            maxLength={80}
            placeholder="e.g. Cash, BCA, GoPay"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ob-account-type">Type</Label>
            <Select id="ob-account-type" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="CASH">Cash</option>
              <option value="BANK">Bank</option>
              <option value="EWALLET">E-wallet</option>
              <option value="SAVINGS">Savings</option>
              <option value="OTHER">Other</option>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ob-balance">Current balance</Label>
            <Input
              id="ob-balance"
              inputMode="decimal"
              required
              value={initialBalance}
              onChange={(e) => setInitialBalance(e.target.value)}
            />
          </div>
        </div>
        <Button type="submit" loading={pending} className="w-full">
          Start tracking
        </Button>
      </form>
    </Card>
  );
}
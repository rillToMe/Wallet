"use client";

import { useState, type FormEvent } from "react";
import { CircleAlert } from "lucide-react";
import type { AccountDTO, CategoryDTO, TransactionDTO } from "@/lib/services/dto";
import { DynamicIcon, COLOR_CLASSES } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { SegmentedControl } from "@/components/ui/segmented";
import type { ActionResult } from "@/app/(app)/accounts/actions";
import { todayInTimezone } from "@/lib/domain/dates";
import { useI18n } from "@/components/i18n/language-provider";
import type { Language } from "@/lib/i18n";

export interface TransactionFormInput {
  type: "INCOME" | "EXPENSE" | "TRANSFER";
  amount: string;
  accountId: string;
  toAccountId?: string;
  categoryId?: string | null;
  transactionDate: string;
  description?: string;
  merchant?: string;
  notes?: string;
  isRefund?: boolean;
  refundOfId?: string | null;
}

export function TransactionForm({
  accounts,
  categories,
  defaultAccountId,
  recentExpenses,
  initial,
  submitLabel,
  onSubmit,
  onDone,
  timezone = "Asia/Jakarta",
  locale = "id-ID",
  incomeOnly = false,
}: {
  accounts: AccountDTO[];
  categories: CategoryDTO[];
  defaultAccountId: string | null;
  recentExpenses: TransactionDTO[];
  initial?: TransactionDTO;
  submitLabel: string;
  onSubmit: (input: TransactionFormInput) => Promise<ActionResult<TransactionDTO>>;
  onDone: () => void;
  timezone?: string;
  locale?: string;
  incomeOnly?: boolean;
}) {
  const { language, t } = useI18n();
  const [type, setType] = useState<TransactionFormInput["type"]>(incomeOnly ? "INCOME" : initial?.type ?? "EXPENSE");
  const [amount, setAmount] = useState(
    initial ? formatInitialAmount(initial) : "",
  );
  const [accountId, setAccountId] = useState(initial?.accountId ?? defaultAccountId ?? accounts[0]?.id ?? "");
  const [toAccountId, setToAccountId] = useState(initial?.toAccountId ?? "");
  const [categoryId, setCategoryId] = useState<string | null>(initial?.categoryId ?? (incomeOnly ? null : recentExpenses.find((entry) => categories.some((category) => category.id === entry.categoryId && !category.archived))?.categoryId ?? null));
  const [date, setDate] = useState(initial?.transactionDate ?? todayInTimezone(timezone).toISOString().slice(0, 10));
  const [description, setDescription] = useState(initial?.description ?? "");
  const [merchant, setMerchant] = useState(initial?.merchant ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [isRefund, setIsRefund] = useState(initial ? BigInt(initial.amountMinor) < 0n : false);
  const [refundOfId, setRefundOfId] = useState<string | null>(initial?.refundOfId ?? null);
  const [error, setError] = useState<{ text: string; language: Language } | null>(null);
  const [pending, setPending] = useState(false);

  const kind = type === "INCOME" ? "INCOME" : "EXPENSE";
  const visibleCategories = categories.filter((c) => c.kind === kind && !c.archived);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (pending) return;
    setError(null);
    setPending(true);
    const input: TransactionFormInput = {
      type,
      amount,
      accountId,
      transactionDate: date,
      description: description || undefined,
      merchant,
      notes,
      ...(type === "TRANSFER"
        ? { toAccountId }
        : { categoryId, isRefund: type === "EXPENSE" ? isRefund : false, refundOfId }),
    };
    try {
      const result = await onSubmit(input);
      if (!result.ok) {
        setError({ text: result.error, language });
        return;
      }
      onDone();
    } catch {
      setError({ text: t("Could not save the transaction. Please try again."), language });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      {error?.language === language && (
        <p role="alert" className="flex items-start gap-2 rounded-sm border-2 border-danger p-3 text-sm font-medium">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {error.text}
        </p>
      )}
      {!incomeOnly && <SegmentedControl
        ariaLabel={t("Transaction type")}
        value={type}
        onChange={(v) => {
          setType(v);
          setCategoryId(null);
        }}
        options={[
          { value: "EXPENSE", label: t("Expense") },
          { value: "INCOME", label: t("Income") },
          { value: "TRANSFER", label: t("Transfer") },
        ]}
      />}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="tx-amount">{t("Amount")}{incomeOnly && ` (${accounts.find((account) => account.id === accountId)?.currency ?? ""})`}</Label>
        <MoneyInput
          id="tx-amount"
          locale={locale}
          autoFocus
          required
          placeholder="0"
          value={amount}
          onValueChange={setAmount}
          className="font-display text-2xl font-bold"
        />
      </div>
      {type === "EXPENSE" && (
        <label className="flex min-h-11 items-center gap-2 text-sm font-bold">
          <input
            type="checkbox"
            checked={isRefund}
            onChange={(e) => setIsRefund(e.target.checked)}
            className="size-5 accent-foreground"
          />
          {t("This is a refund")}
        </label>
      )}
      {type === "EXPENSE" && isRefund && (
        <div className="flex flex-col gap-1.5">
           <Label htmlFor="tx-refund-of">{t("Original expense (optional)")}</Label>
          <Select
            id="tx-refund-of"
            value={refundOfId ?? ""}
            onChange={(e) => setRefundOfId(e.target.value || null)}
          >
            <option value="">{t("Select…")}</option>
            {recentExpenses.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.transactionDate} — {entry.description || entry.categoryName || t("Expense")}
              </option>
            ))}
          </Select>
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="tx-account">{t(incomeOnly ? "Wallet" : type === "TRANSFER" ? "From account" : "Account")}</Label>
        <Select id="tx-account" required value={accountId} onChange={(e) => setAccountId(e.target.value)}>
            {accounts.filter((a) => !a.archived || a.id === initial?.accountId).map((a) => (
            <option key={a.id} value={a.id}>
              {a.name} ({a.currency})
            </option>
          ))}
        </Select>
      </div>
      {type === "TRANSFER" && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="tx-to-account">{t("To account")}</Label>
          <Select id="tx-to-account" required value={toAccountId} onChange={(e) => setToAccountId(e.target.value)}>
            <option value="">{t("Select…")}</option>
            {accounts
              .filter((a) => a.id !== accountId && (!a.archived || a.id === initial?.toAccountId) && a.currency === accounts.find((account) => account.id === accountId)?.currency)
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.currency})
                </option>
              ))}
          </Select>
        </div>
      )}
      {type !== "TRANSFER" && (
        <fieldset>
          <legend className="mb-1.5 text-sm font-bold">{t("Category")}</legend>
          <div className="grid grid-cols-3 gap-2">
            {visibleCategories.map((c) => {
              const selected = categoryId === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setCategoryId(selected ? null : c.id)}
                  className={`flex min-h-11 flex-col items-center gap-1 rounded-sm border-2 p-2 text-xs font-bold ${
                    selected ? "border-border bg-primary shadow-sm" : "border-border bg-surface hover:bg-muted"
                  }`}
                >
                  <span className={`flex size-7 items-center justify-center rounded-sm border-2 border-border ${COLOR_CLASSES[c.color] ?? "bg-muted"}`}>
                    <DynamicIcon name={c.icon} className="size-4" />
                  </span>
                  <span className="line-clamp-2 text-center">{c.name}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      )}
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="tx-date">{t("Date")}</Label>
          <Input id="tx-date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="tx-description">{t("Note (optional)")}</Label>
          <Input
            id="tx-description"
            maxLength={200}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </div>
      <details>
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold">{t("Merchant and notes")}</summary>
        <div className="mt-2 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-sm font-bold">{t("Merchant")}<Input maxLength={120} value={merchant} onChange={(event) => setMerchant(event.target.value)} /></label>
          <label className="flex flex-col gap-1.5 text-sm font-bold">{t("Notes")}<Input maxLength={2000} value={notes} onChange={(event) => setNotes(event.target.value)} /></label>
        </div>
      </details>
      <Button type="submit" loading={pending} className="w-full">
        {submitLabel}
      </Button>
    </form>
  );
}

function formatInitialAmount(t: TransactionDTO): string {
  const minor = BigInt(t.amountMinor);
  const abs = minor < 0n ? -minor : minor;
  if (t.currency === "USD") {
    const whole = abs / 100n;
    const cents = (abs % 100n).toString().padStart(2, "0");
    return `${whole}.${cents}`;
  }
  return abs.toString();
}

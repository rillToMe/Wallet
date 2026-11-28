import { ArrowLeftRight, TrendingDown, TrendingUp } from "lucide-react";
import type { TransactionDTO } from "@/lib/services/dto";
import { DynamicIcon, COLOR_CLASSES } from "@/lib/icons";
import { MoneyText } from "@/components/ui/money-text";
import { enumLabel, getTranslator, type Language } from "@/lib/i18n";

export function TransactionRow({
  transaction: t,
  locale,
  language,
}: {
  transaction: TransactionDTO;
  locale: string;
  language: Language;
}) {
  const translate = getTranslator(language);
  const isTransfer = t.type === "TRANSFER";
  const isIncome = t.type === "INCOME";
  const isRefund = !isIncome && !isTransfer && BigInt(t.amountMinor) < 0n;
  const sign = isIncome || isRefund ? "+" : isTransfer ? "" : "−";
  const displayMinor = isRefund ? (-BigInt(t.amountMinor)).toString() : t.amountMinor;
  const chipClass = isTransfer
    ? "bg-muted"
    : isIncome
      ? "bg-accent"
      : "bg-secondary";

  return (
    <div className="flex w-full items-center gap-3 text-left">
      <span
        className={`flex size-10 shrink-0 items-center justify-center rounded-sm border-2 border-border ${
          isTransfer ? "bg-muted" : COLOR_CLASSES[t.categoryColor ?? "muted"] ?? "bg-muted"
        }`}
      >
        {t.categoryIcon && !isTransfer ? (
          <DynamicIcon name={t.categoryIcon} className="size-5" />
        ) : isTransfer ? (
          <ArrowLeftRight className="size-5" aria-hidden />
        ) : isIncome ? (
          <TrendingUp className="size-5" aria-hidden />
        ) : (
          <TrendingDown className="size-5" aria-hidden />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold">
          {t.description || t.categoryName || enumLabel(t.type, translate)}
          {isRefund && (
            <span className="ml-2 rounded-sm border border-border bg-surface px-1 text-xs font-bold uppercase">
              {translate("Refund")}
            </span>
          )}
        </span>
        <span className="block truncate text-xs text-muted-foreground">
          {isTransfer ? `${t.accountName} → ${t.toAccountName}` : t.accountName}
          {" · "}
          {t.transactionDate}
          {t.merchant ? ` · ${t.merchant}` : ""}
        </span>
      </span>
      <span className={`shrink-0 rounded-sm border-2 border-border px-1.5 py-0.5 ${chipClass}`}>
        {isTransfer ? (
          <ArrowLeftRight className="size-3.5" aria-hidden />
        ) : isIncome ? (
          <TrendingUp className="size-3.5" aria-hidden />
        ) : (
          <TrendingDown className="size-3.5" aria-hidden />
        )}
        <span className="sr-only">{enumLabel(t.type, translate)}</span>
      </span>
      <span className="shrink-0 text-base">
        {sign}
        <MoneyText minor={displayMinor} currency={t.currency} locale={locale} />
      </span>
    </div>
  );
}

import { formatMoney, type Currency } from "@/lib/domain/money";

export function MoneyText({
  minor,
  currency,
  locale,
  className = "",
}: {
  minor: bigint | string;
  currency: string;
  locale: string;
  className?: string;
}) {
  const value = typeof minor === "string" ? BigInt(minor) : minor;
  return (
    <span className={`font-display font-bold tabular-nums ${className}`}>
      {formatMoney(value, currency as Currency, locale)}
    </span>
  );
}
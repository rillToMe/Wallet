import { formatMoney, type Currency } from "@/lib/domain/money";

export function MoneyText({
  minor,
  currency,
  locale,
  className = "",
}: {
  minor: bigint | string | null;
  currency: string;
  locale: string;
  className?: string;
}) {
  const value = typeof minor === "string" ? BigInt(minor) : minor;
  return (
    <span className={`font-display font-bold tabular-nums [overflow-wrap:anywhere] ${className}`}>
      {value === null ? "N/A" : formatMoney(value, currency as Currency, locale)}
    </span>
  );
}

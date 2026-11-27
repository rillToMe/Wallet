function separators(locale: string) {
  const parts = new Intl.NumberFormat(locale, { minimumFractionDigits: 1 }).formatToParts(1000n);
  return {
    group: parts.find((part) => part.type === "group")?.value ?? ".",
    decimal: parts.find((part) => part.type === "decimal")?.value ?? ",",
  };
}

export function formatMoneyInput(value: string, locale = "id-ID"): string {
  if (!value || !/^\d*(\.\d*)?$/.test(value)) return value;
  const { group, decimal } = separators(locale);
  const [whole, fraction] = value.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, group);
  return fraction === undefined ? grouped : `${grouped}${decimal}${fraction}`;
}

export function parseMoneyInput(value: string, locale = "id-ID"): string | null {
  const { group, decimal } = separators(locale);
  const normalized = value.trim().split(group).join("").replace(decimal, ".");
  if (!/^\d*(\.\d*)?$/.test(normalized)) return null;
  return normalized.startsWith(".") ? `0${normalized}` : normalized;
}

export function moneyInputCaret(value: string, position: number, formatted: string, locale = "id-ID"): number {
  const { group, decimal } = separators(locale);
  let remaining = value.slice(0, position).split(group).join("").length;
  if (remaining === 0) return 0;
  if (value.startsWith(decimal)) remaining++;
  for (let index = 0; index < formatted.length; index++) {
    if (formatted[index] !== group) remaining--;
    if (remaining === 0) return index + 1;
  }
  return formatted.length;
}

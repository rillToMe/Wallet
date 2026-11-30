import { id } from "./id";

export type Language = "id" | "en";
export type MessageKey = keyof typeof id;
export type MessageValues = Record<string, string | number | bigint>;
export type Translator = (key: MessageKey, values?: MessageValues) => string;
export const LANGUAGE_COOKIE = "dompetin.language";

export function isLanguage(value: unknown): value is Language {
  return value === "id" || value === "en";
}

export function resolveLanguage(value: unknown): Language {
  return isLanguage(value) ? value : "id";
}

export function isMessageKey(value: string): value is MessageKey {
  return Object.hasOwn(id, value);
}

export function getTranslator(language: Language): Translator {
  return (key, values = {}) => {
    const message = language === "id" ? id[key] : key;
    return message.replace(/\{(\w+)\}/g, (placeholder, name: string) =>
      Object.hasOwn(values, name) ? String(values[name]) : placeholder,
    );
  };
}

export function enumLabel(value: string, t: Translator): string {
  const labels: Record<string, MessageKey> = {
    CASH: "Cash", BANK: "Bank", EWALLET: "E-wallet", SAVINGS: "Savings", OTHER: "Other",
    INCOME: "Income", EXPENSE: "Expense", TRANSFER: "Transfer",
    ACTIVE: "Active", COMPLETED: "Completed", ARCHIVED: "Archived",
    "7-day": "7-day average", "30-day": "30-day average", user: "User baseline",
    MONTHLY_ALLOWANCE: "Monthly allowance", INTERNSHIP: "PKL or internship", MONTHLY_SALARY: "Monthly salary", IRREGULAR_INCOME: "Irregular income",
  };
  return labels[value] ? t(labels[value]) : value;
}

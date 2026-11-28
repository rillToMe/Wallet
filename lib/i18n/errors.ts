import { ZodError } from "zod";
import { MoneyError } from "../domain/money";
import { ServiceError } from "../services/errors";
import { getTranslator, isMessageKey, type Language, type MessageKey } from ".";

const fields: Record<string, MessageKey> = {
  name: "Name", email: "Email", amount: "Amount", initialBalance: "Initial balance", currency: "Currency",
  type: "Type", accountId: "Account", categoryId: "Category", transactionDate: "Date", entryDate: "Date",
  nextIncomeDate: "Next income date", timezone: "Timezone", locale: "Number and date locale",
  language: "Language", target: "Savings goals", month: "Month", rate: "Enter the exchange rate",
  photo: "Profile photo", confirmation: "Type DELETE to confirm", defaultAccountId: "Default account",
};

export function localizeError(error: unknown, language: Language): string {
  const t = getTranslator(language);
  if (error instanceof ZodError) {
    const issue = error.issues[0];
    if (!issue) return t("Enter a valid value");
    let message: string;
    if (isMessageKey(issue.message)) message = t(issue.message);
    else if (issue.code === "too_small") message = t(issue.minimum === 1 ? "This field is required" : "Value is too short or too small");
    else if (issue.code === "too_big") message = t("Value is too long or too large");
    else if (issue.code === "invalid_value") message = t("Choose a valid option");
    else if (issue.code === "invalid_format" && issue.format === "email") message = t("Enter a valid email");
    else message = t("Enter a valid value");
    const field = fields[String(issue.path.at(-1))];
    return field ? `${t(field)}: ${message}` : message;
  }
  if (error instanceof MoneyError) {
    if (error.code === "PRECISION") {
      const match = /^(IDR|USD) accepts at most (\d+)/.exec(error.message);
      if (match) return t("{currency} accepts at most {count} decimal place(s)", { currency: match[1], count: match[2] });
    }
    return isMessageKey(error.message) ? t(error.message) : t("Enter a valid amount");
  }
  if (error instanceof ServiceError) return isMessageKey(error.message) ? t(error.message) : t("Something went wrong. Please try again.");
  if (error instanceof Error && error.message === "UNAUTHORIZED") return t("Sign in to continue.");
  if (typeof error === "object" && error !== null && "code" in error) {
    if (error.code === "P2002") return t("A record with these details already exists.");
    if (error.code === "P2034") return t("Data changed during this request. Please try again.");
  }
  return t("Something went wrong. Please try again.");
}

import { Field, FieldGroup, MoneyField } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { moneyInputValue } from "@/lib/domain/money";
import { formatMoneyInput } from "@/lib/money-input";
import type { GoalView } from "@/lib/services/goals";
import { getTranslator, type Language } from "@/lib/i18n";

export function GoalFields({ currency, locale, language, goal }: { currency: string; locale: string; language: Language; goal?: GoalView }) {
  const t = getTranslator(language);
  return <><Field label={t("Name")} name="name" placeholder={t("e.g. New laptop")} maxLength={80} required defaultValue={goal?.name} /><MoneyField label={t("Target ({currency})", { currency })} name="target" locale={locale} placeholder={t("e.g. {value}", { value: formatMoneyInput(currency === "USD" ? "500.00" : "5000000", locale) })} required defaultValue={goal ? moneyInputValue(BigInt(goal.targetMinor), currency) : ""} /><Field label={t("Deadline (optional)")} name="deadline" type="date" defaultValue={goal?.deadline ?? ""} /><FieldGroup label={t("Priority")}><Select name="priority" defaultValue={goal?.priority ?? 2}><option value="1">{t("1 - High")}</option><option value="2">{t("2 - Normal")}</option><option value="3">{t("3 - Low")}</option></Select></FieldGroup><Field label={t("Description")} name="description" placeholder={t("e.g. Save for next semester")} maxLength={2000} defaultValue={goal?.description ?? ""} /></>;
}

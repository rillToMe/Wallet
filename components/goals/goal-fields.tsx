import { Field, FieldGroup, MoneyField } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { moneyInputValue } from "@/lib/domain/money";
import { formatMoneyInput } from "@/lib/money-input";
import type { GoalView } from "@/lib/services/goals";

export function GoalFields({ currency, locale, goal }: { currency: string; locale: string; goal?: GoalView }) {
  return <><Field label="Name" name="name" placeholder="e.g. New laptop" maxLength={80} required defaultValue={goal?.name} /><MoneyField label={`Target (${currency})`} name="target" locale={locale} placeholder={`e.g. ${formatMoneyInput(currency === "USD" ? "500.00" : "5000000", locale)}`} required defaultValue={goal ? moneyInputValue(BigInt(goal.targetMinor), currency) : ""} /><Field label="Deadline (optional)" name="deadline" type="date" defaultValue={goal?.deadline ?? ""} /><FieldGroup label="Priority"><Select name="priority" defaultValue={goal?.priority ?? 2}><option value="1">1 — High</option><option value="2">2 — Normal</option><option value="3">3 — Low</option></Select></FieldGroup><Field label="Description" name="description" placeholder="e.g. Save for next semester" maxLength={2000} defaultValue={goal?.description ?? ""} /></>;
}

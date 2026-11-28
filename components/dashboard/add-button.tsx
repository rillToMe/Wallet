"use client";

import { Button } from "@/components/ui/button";
import { useQuickAdd } from "@/components/transactions/quick-add";
import { useI18n } from "@/components/i18n/language-provider";

export function AddTransactionButton() {
  const { t } = useI18n();
  const { openQuickAdd } = useQuickAdd();
  return <Button onClick={openQuickAdd}>{t("Add transaction")}</Button>;
}

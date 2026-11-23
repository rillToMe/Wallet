"use client";

import { Button } from "@/components/ui/button";
import { useQuickAdd } from "@/components/transactions/quick-add";

export function AddTransactionButton() {
  const { openQuickAdd } = useQuickAdd();
  return <Button onClick={openQuickAdd}>Add transaction</Button>;
}
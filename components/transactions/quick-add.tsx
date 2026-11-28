"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { AccountDTO, CategoryDTO, TransactionDTO } from "@/lib/services/dto";
import { Modal } from "@/components/ui/modal";
import { TransactionForm } from "./transaction-form";
import { createTransactionAction } from "@/app/(app)/transactions/actions";
import { useI18n } from "@/components/i18n/language-provider";

interface QuickAddContextValue {
  openQuickAdd: () => void;
  openAddMoney: () => void;
}

const QuickAddContext = createContext<QuickAddContextValue>({
  openQuickAdd: () => {},
  openAddMoney: () => {},
});

export const useQuickAdd = () => useContext(QuickAddContext);

export function QuickAddProvider({
  accounts,
  categories,
  defaultAccountId,
  recentExpenses,
  children,
  timezone,
  locale,
}: {
  accounts: AccountDTO[];
  categories: CategoryDTO[];
  defaultAccountId: string | null;
  recentExpenses: TransactionDTO[];
  children: ReactNode;
  timezone: string;
  locale: string;
}) {
  const { t } = useI18n();
  const [mode, setMode] = useState<"transaction" | "income" | null>(null);
  const openQuickAdd = useCallback(() => setMode("transaction"), []);
  const openAddMoney = useCallback(() => setMode("income"), []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "n" && e.key !== "N") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (document.querySelector("dialog[open]")) return;
      e.preventDefault();
      setMode("transaction");
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <QuickAddContext.Provider value={{ openQuickAdd, openAddMoney }}>
      {children}
      <Modal open={mode !== null} onClose={() => setMode(null)} title={t(mode === "income" ? "Add money" : "Add transaction")}>
        {accounts.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("Create an account first — transactions need a wallet.")}
          </p>
        ) : (
          mode !== null && (
            <>
              {mode === "income" && (
                <p className="mb-4 text-sm text-muted-foreground">
                  {t("Choose a wallet and enter the amount received. This will be recorded as income.")}
                </p>
              )}
              <TransactionForm
                key={mode}
                accounts={accounts}
                categories={categories}
                defaultAccountId={defaultAccountId}
                recentExpenses={recentExpenses}
                incomeOnly={mode === "income"}
                submitLabel={t(mode === "income" ? "Add money" : "Save")}
                onSubmit={createTransactionAction}
                onDone={() => setMode(null)}
                timezone={timezone}
                locale={locale}
              />
            </>
          )
        )}
      </Modal>
    </QuickAddContext.Provider>
  );
}

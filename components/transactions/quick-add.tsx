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

interface QuickAddContextValue {
  openQuickAdd: () => void;
}

const QuickAddContext = createContext<QuickAddContextValue>({ openQuickAdd: () => {} });

export const useQuickAdd = () => useContext(QuickAddContext);

export function QuickAddProvider({
  accounts,
  categories,
  defaultAccountId,
  recentExpenses,
  children,
}: {
  accounts: AccountDTO[];
  categories: CategoryDTO[];
  defaultAccountId: string | null;
  recentExpenses: TransactionDTO[];
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const openQuickAdd = useCallback(() => setOpen(true), []);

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
      setOpen(true);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <QuickAddContext.Provider value={{ openQuickAdd }}>
      {children}
      <Modal open={open} onClose={() => setOpen(false)} title="Add transaction">
        {accounts.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Create an account first — transactions need a wallet.
          </p>
        ) : (
          <TransactionForm
            accounts={accounts}
            categories={categories}
            defaultAccountId={defaultAccountId}
            recentExpenses={recentExpenses}
            submitLabel="Save"
            onSubmit={createTransactionAction}
            onDone={() => setOpen(false)}
          />
        )}
      </Modal>
    </QuickAddContext.Provider>
  );
}
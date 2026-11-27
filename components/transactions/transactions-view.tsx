"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, SearchX, CircleAlert, ArrowLeftRight, SlidersHorizontal, Plus } from "lucide-react";
import type { AccountDTO, CategoryDTO, TransactionDTO } from "@/lib/services/dto";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { MoneyText } from "@/components/ui/money-text";
import { FieldGroup } from "@/components/ui/field";
import { TransactionRow } from "./transaction-row";
import { TransactionForm } from "./transaction-form";
import { useQuickAdd } from "./quick-add";
import {
  listTransactionsAction,
  updateTransactionAction,
  deleteTransactionAction,
} from "@/app/(app)/transactions/actions";

interface Filters {
  type?: string;
  accountId?: string;
  categoryId?: string;
  from?: string;
  to?: string;
  q?: string;
  sort?: "date-desc" | "date-asc" | "amount-desc" | "amount-asc";
}

export function TransactionsView({
  initialItems,
  initialCursor,
  accounts,
  categories,
  defaultAccountId,
  recentExpenses,
  locale,
  timezone,
}: {
  initialItems: TransactionDTO[];
  initialCursor: string | null;
  accounts: AccountDTO[];
  categories: CategoryDTO[];
  defaultAccountId: string | null;
  recentExpenses: TransactionDTO[];
  locale: string;
  timezone: string;
}) {
  const router = useRouter();
  const { openQuickAdd } = useQuickAdd();
  const [items, setItems] = useState(initialItems);
  const [cursor, setCursor] = useState(initialCursor);
  const [filters, setFilters] = useState<Filters>({});
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<TransactionDTO | null>(null);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, setPending] = useState(false);
  const firstRender = useRef(true);

  const fetchList = useCallback(
    async (f: Filters, cursorArg?: string) => {
      setLoading(true);
      setError(null);
      const clean = Object.fromEntries(
        Object.entries({ ...f, cursor: cursorArg }).filter(([, v]) => v !== undefined && v !== ""),
      );
      const result = await listTransactionsAction(clean);
      setLoading(false);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setItems((prev) => (cursorArg ? [...prev, ...result.data.items] : result.data.items));
      setCursor(result.data.nextCursor);
    },
    [],
  );

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const timer = setTimeout(() => {
      fetchList({ ...filters, q: search || undefined });
    }, 300);
    return () => clearTimeout(timer);
  }, [search, filters, fetchList]);

  function setFilter(key: keyof Filters, value: string) {
    setFilters((prev) => ({ ...prev, [key]: value || undefined }));
  }

  const activeFilterCount = Object.entries(filters).filter(([key, value]) => value && (key !== "sort" || value !== "date-desc")).length;
  const hasFilters = activeFilterCount > 0 || search !== "";

  return (
    <div>
      <div className="flex items-center gap-3">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            aria-label="Search transactions"
            placeholder="Search description or merchant…"
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="hidden shrink-0 md:block">
          <Button type="button" onClick={openQuickAdd}>
            <Plus className="size-5" aria-hidden />
            Add transaction
          </Button>
        </div>
        <Button
          type="button"
          variant={activeFilterCount > 0 ? "primary" : "secondary"}
          className="shrink-0"
          aria-label={`Filter data${activeFilterCount > 0 ? `, ${activeFilterCount} active filter${activeFilterCount === 1 ? "" : "s"}` : ""}`}
          aria-haspopup="dialog"
          aria-expanded={filtersOpen}
          title="Filter data"
          onClick={() => setFiltersOpen(true)}
        >
          <SlidersHorizontal className="size-5" aria-hidden />
          <span className="hidden sm:inline">Filter data</span>
          {activeFilterCount > 0 && <span aria-hidden className="flex size-6 items-center justify-center rounded-sm border-2 border-border bg-surface text-xs text-foreground">{activeFilterCount}</span>}
        </Button>
      </div>

      <Modal open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filter transactions">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FieldGroup label="Type">
            <Select aria-label="Filter by type" value={filters.type ?? ""} onChange={(e) => setFilter("type", e.target.value)}>
              <option value="">All types</option>
              <option value="INCOME">Income</option>
              <option value="EXPENSE">Expense</option>
              <option value="TRANSFER">Transfer</option>
            </Select>
          </FieldGroup>
          <FieldGroup label="Account">
            <Select aria-label="Filter by account" value={filters.accountId ?? ""} onChange={(e) => setFilter("accountId", e.target.value)}>
              <option value="">All accounts</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </Select>
          </FieldGroup>
          <FieldGroup label="Category">
            <Select aria-label="Filter by category" value={filters.categoryId ?? ""} onChange={(e) => setFilter("categoryId", e.target.value)}>
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </FieldGroup>
          <FieldGroup label="Sort by">
            <Select aria-label="Sort transactions" value={filters.sort ?? "date-desc"} onChange={(event) => setFilter("sort", event.target.value)}><option value="date-desc">Newest first</option><option value="date-asc">Oldest first</option><option value="amount-desc">Amount: high to low (per currency)</option><option value="amount-asc">Amount: low to high (per currency)</option></Select>
          </FieldGroup>
          <FieldGroup label="From date">
            <Input type="date" aria-label="From date" className="min-w-0" value={filters.from ?? ""} onChange={(e) => setFilter("from", e.target.value)} />
          </FieldGroup>
          <FieldGroup label="To date">
            <Input type="date" aria-label="To date" className="min-w-0" value={filters.to ?? ""} onChange={(e) => setFilter("to", e.target.value)} />
          </FieldGroup>
        </div>
        {error && <p role="alert" className="mt-4 flex items-start gap-2 text-sm font-medium"><CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />{error}</p>}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <Button variant="secondary" disabled={activeFilterCount === 0} onClick={() => { setFilters({}); setError(null); }}>Reset filters</Button>
          <Button onClick={() => setFiltersOpen(false)}>View results</Button>
        </div>
      </Modal>

      {error && !filtersOpen && (
        <p role="alert" className="mt-4 flex items-start gap-2 rounded-sm border-2 border-danger bg-surface p-3 text-sm font-medium">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}

      {items.length === 0 && !loading ? (
        <div className="mt-6">
          {hasFilters ? (
            <EmptyState
              icon={SearchX}
              title="No matches"
              description="No transactions match these filters. Clear them to see everything."
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearch("");
                    setFilters({});
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={ArrowLeftRight}
              title="Record your first transaction"
              description="Use the button below. An expense takes two fields: amount and save."
              action={<Button onClick={openQuickAdd}>Add transaction</Button>}
            />
          )}
        </div>
      ) : (
        <>
          <ul className="mt-4 divide-y-2 divide-border rounded-sm border-2 border-border bg-surface shadow-md">
            {items.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => {
                    setDetail(t);
                    setEditing(false);
                    setConfirmDelete(false);
                  }}
                  className="flex min-h-14 w-full items-center p-3 hover:bg-muted"
                >
                  <TransactionRow transaction={t} locale={locale} />
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {items.length} loaded{loading ? " · loading…" : ""}
            </p>
            {cursor && (
              <Button variant="secondary" loading={loading} onClick={() => fetchList({ ...filters, q: search || undefined }, cursor)}>
                Load more
              </Button>
            )}
          </div>
        </>
      )}

      <Modal
        open={detail !== null && !editing}
        onClose={() => setDetail(null)}
        title={editing ? "Edit transaction" : "Transaction"}
      >
        {detail && !editing && (
          <div className="flex flex-col gap-4">
            <TransactionRow transaction={detail} locale={locale} />
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <dt className="font-bold">Type</dt>
              <dd>{detail.type}</dd>
              <dt className="font-bold">Account</dt>
              <dd>{detail.accountName}</dd>
              {detail.toAccountName && (
                <>
                  <dt className="font-bold">To account</dt>
                  <dd>{detail.toAccountName}</dd>
                </>
              )}
              {detail.categoryName && (
                <>
                  <dt className="font-bold">Category</dt>
                  <dd>{detail.categoryName}</dd>
                </>
              )}
              <dt className="font-bold">Date</dt>
              <dd>{detail.transactionDate}</dd>
              {detail.merchant && (
                <>
                  <dt className="font-bold">Merchant</dt>
                  <dd>{detail.merchant}</dd>
                </>
              )}
              {detail.notes && (
                <>
                  <dt className="font-bold">Notes</dt>
                  <dd>{detail.notes}</dd>
                </>
              )}
            </dl>
            {confirmDelete ? (
              <div className="rounded-sm border-2 border-danger p-3">
                <p className="text-sm font-medium">
                  Delete this transaction of{" "}
                  <MoneyText minor={detail.amountMinor} currency={detail.currency} locale={locale} />?
                  Balances update immediately. This cannot be undone.
                </p>
                <div className="mt-3 flex gap-2">
                  <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
                    Cancel
                  </Button>
                  <Button
                    variant="danger"
                    loading={pending}
                    onClick={async () => {
                      setPending(true);
                      const result = await deleteTransactionAction(detail.id);
                      setPending(false);
                      if (!result.ok) {
                        setError(result.error);
                        return;
                      }
                      setDetail(null);
                      setConfirmDelete(false);
                      fetchList({ ...filters, q: search || undefined });
                      router.refresh();
                    }}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => setEditing(true)}>
                  Edit
                </Button>
                <Button variant="danger" onClick={() => setConfirmDelete(true)}>
                  Delete
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal open={detail !== null && editing} onClose={() => setEditing(false)} title="Edit transaction">
        {detail && editing && (
          <TransactionForm
            accounts={accounts}
            categories={categories}
            defaultAccountId={defaultAccountId}
            timezone={timezone}
            locale={locale}
            recentExpenses={recentExpenses}
            initial={detail}
            submitLabel="Save changes"
            onSubmit={async (input) => {
              const result = await updateTransactionAction(detail.id, input);
              if (result.ok) {
                setEditing(false);
                setDetail(null);
                fetchList({ ...filters, q: search || undefined });
                router.refresh();
              }
              return result;
            }}
            onDone={() => {}}
          />
        )}
      </Modal>
    </div>
  );
}

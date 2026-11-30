"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Plus, CircleAlert, Archive, ArchiveRestore, Star, Trash2, Pencil, BanknoteArrowUp } from "lucide-react";
import type { AccountDTO } from "@/lib/services/dto";
import { DynamicIcon, COLOR_CLASSES, ACCOUNT_ICONS, COLOR_TOKENS } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Modal } from "@/components/ui/modal";
import { MoneyText } from "@/components/ui/money-text";
import { MoneyInput } from "@/components/ui/money-input";
import { EmptyState } from "@/components/ui/empty-state";
import { Wallet } from "lucide-react";
import { useQuickAdd } from "@/components/transactions/quick-add";
import { useI18n } from "@/components/i18n/language-provider";
import { enumLabel, isMessageKey, type Language, type MessageKey } from "@/lib/i18n";
import {
  createAccountAction,
  updateAccountAction,
  adjustInitialBalanceAction,
  archiveAccountAction,
  setDefaultAccountAction,
  deleteAccountAction,
} from "@/app/(app)/accounts/actions";

const TYPE_LABELS: Record<string, MessageKey> = {
  CASH: "Cash",
  BANK: "Bank",
  EWALLET: "E-wallet",
  SAVINGS: "Savings",
  OTHER: "Other",
};

export function AccountsManager({
  accounts,
  balances,
  defaultAccountId,
  locale,
}: {
  accounts: AccountDTO[];
  balances: Record<string, string>;
  defaultAccountId: string | null;
  locale: string;
}) {
  const { language, t } = useI18n();
  const router = useRouter();
  const { openAddMoney } = useQuickAdd();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AccountDTO | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AccountDTO | null>(null);
  const [error, setError] = useState<{ text: string; language: Language } | null>(null);
  const [pending, setPending] = useState(false);

  const active = accounts.filter((a) => !a.archived);
  const archived = accounts.filter((a) => a.archived);

  async function run(action: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    setPending(true);
    const result = await action();
    setPending(false);
    if (!result.ok) {
      setError({ text: result.error ?? t("Something went wrong."), language });
      return false;
    }
    router.refresh();
    return true;
  }

  return (
    <div>
      {error?.language === language && (
        <p role="alert" className="mb-4 flex items-start gap-2 rounded-sm border-2 border-danger bg-surface p-3 text-sm font-medium">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {error.text}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button onClick={openAddMoney} disabled={active.length === 0}>
          <BanknoteArrowUp className="size-5" aria-hidden /> {t("Add money")}
        </Button>
        <Button variant="secondary" onClick={() => setCreating(true)}>
          <Plus className="size-5" aria-hidden /> {t("Add account")}
        </Button>
      </div>

      {active.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={Wallet}
            title={t("Add your first wallet")}
            description={t("Cash, bank, e-wallet - record where your money is so Dompetin can track it.")}
          />
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {active.map((account) => (
            <AccountCard
              key={account.id}
              account={account}
              balance={balances[account.id] ?? "0"}
              locale={locale}
              isDefault={account.id === defaultAccountId}
              pending={pending}
              onEdit={() => setEditing(account)}
              onSetDefault={() => run(() => setDefaultAccountAction(account.id))}
              onArchive={() => run(() => archiveAccountAction(account.id, true))}
              onDelete={() => setConfirmDelete(account)}
            />
          ))}
        </ul>
      )}

      {archived.length > 0 && (
        <section className="mt-8">
          <h2 className="font-display text-xl font-bold">{t("Archived")}</h2>
          <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {archived.map((account) => (
              <li key={account.id} className="rounded-sm border-2 border-border bg-muted p-4">
                <Link href={`/accounts/${account.id}`} className="inline-flex min-h-11 items-center font-bold underline">{account.name}</Link>
                <p className="text-sm text-muted-foreground">
                  {enumLabel(account.type, t)} · {account.currency}
                </p>
                <Button
                  variant="secondary"
                  className="mt-3"
                  loading={pending}
                  onClick={() => run(() => archiveAccountAction(account.id, false))}
                >
                  <ArchiveRestore className="size-4" aria-hidden /> {t("Unarchive")}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Modal open={creating} onClose={() => setCreating(false)} title={t("New account")}>
        <AccountForm
          locale={locale}
          pending={pending}
          onSubmit={async (input) => {
            const ok = await run(() => createAccountAction(input));
            if (ok) setCreating(false);
          }}
        />
      </Modal>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={t("Edit account")}>
        {editing && (
          <EditAccountForm
            account={editing}
            locale={locale}
            pending={pending}
            onSubmit={async (input) => {
              const ok = await run(() => updateAccountAction({ id: editing.id, ...input }));
              if (ok) setEditing(null);
            }}
            onAdjustBalance={async (amount) => {
              const ok = await run(() => adjustInitialBalanceAction(editing.id, amount));
              if (ok) setEditing(null);
            }}
          />
        )}
      </Modal>

      <Modal open={confirmDelete !== null} onClose={() => setConfirmDelete(null)} title={t("Delete account?")}>
        {confirmDelete && (
          <div>
            <p className="text-sm">
              {t("Delete {name}? Only accounts with no transactions can be deleted. Otherwise, archive it to keep the history.", { name: confirmDelete.name })}
            </p>
            <div className="mt-4 flex gap-3">
              <Button variant="secondary" onClick={() => setConfirmDelete(null)}>
                {t("Cancel")}
              </Button>
              <Button
                variant="danger"
                loading={pending}
                onClick={async () => {
                  const ok = await run(() => deleteAccountAction(confirmDelete.id));
                  if (ok) setConfirmDelete(null);
                }}
              >
                {t("Delete")}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function AccountCard({
  account,
  balance,
  locale,
  isDefault,
  pending,
  onEdit,
  onSetDefault,
  onArchive,
  onDelete,
}: {
  account: AccountDTO;
  balance: string;
  locale: string;
  isDefault: boolean;
  pending: boolean;
  onEdit: () => void;
  onSetDefault: () => void;
  onArchive: () => void;
  onDelete: () => void;
}) {
  const { t } = useI18n();
  const negative = BigInt(balance) < 0n;
  return (
    <li className="rounded-sm border-2 border-border bg-surface p-4 shadow-md">
      <div className="flex items-center gap-3">
        <span className={`flex size-10 items-center justify-center rounded-sm border-2 border-border ${COLOR_CLASSES[account.color] ?? "bg-muted"}`}>
          <DynamicIcon name={account.icon} className="size-5" />
        </span>
        <div className="min-w-0">
          <Link href={`/accounts/${account.id}`} className="inline-flex min-h-11 items-center break-words font-bold underline">{account.name}</Link>
          <p className="text-xs text-muted-foreground">
            {enumLabel(account.type, t)} · {account.currency}
          </p>
        </div>
        {isDefault && (
          <span className="ml-auto rounded-sm border-2 border-border bg-primary px-2 py-0.5 text-xs font-bold uppercase">
            {t("Default")}
          </span>
        )}
      </div>
      <p className={`mt-3 text-2xl ${negative ? "text-danger" : ""}`}>
        <MoneyText minor={balance} currency={account.currency} locale={locale} />
        {negative && <span className="ml-2 text-xs font-bold uppercase">{t("Overdrawn")}</span>}
      </p>
      <div className="mt-3 flex flex-wrap gap-1">
        <IconAction label={t("Edit")} onClick={onEdit} icon={Pencil} />
        {!isDefault && <IconAction label={t("Make default")} onClick={onSetDefault} icon={Star} disabled={pending} />}
        <IconAction label={t("Archive")} onClick={onArchive} icon={Archive} disabled={pending} />
        <IconAction label={t("Delete")} onClick={onDelete} icon={Trash2} />
      </div>
    </li>
  );
}

function IconAction({
  label,
  onClick,
  icon: Icon,
  disabled,
}: {
  label: string;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className="flex size-11 items-center justify-center rounded-sm border-2 border-border bg-surface shadow-sm hover:bg-muted active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
    >
      <Icon className="size-4" />
    </button>
  );
}

function AccountForm({
  locale,
  pending,
  onSubmit,
}: {
  locale: string;
  pending: boolean;
  onSubmit: (input: {
    name: string;
    type: string;
    currency: string;
    initialBalance: string;
    color: string;
    icon: string;
  }) => void;
}) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [type, setType] = useState("CASH");
  const [currency, setCurrency] = useState("IDR");
  const [initialBalance, setInitialBalance] = useState("0");
  const [color, setColor] = useState("yellow");
  const [icon, setIcon] = useState("wallet");

  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        onSubmit({ name, type, currency, initialBalance, color, icon });
      }}
      className="flex flex-col gap-4"
      noValidate
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="acc-name">{t("Name")}</Label>
        <Input id="acc-name" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="acc-type">{t("Type")}</Label>
          <Select id="acc-type" value={type} onChange={(e) => setType(e.target.value)}>
            {Object.entries(TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {t(label)}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="acc-currency">{t("Currency")}</Label>
          <Select id="acc-currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            <option value="IDR">IDR</option>
            <option value="USD">USD</option>
          </Select>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="acc-balance">{t("Initial balance")}</Label>
        <MoneyInput id="acc-balance" locale={locale} required value={initialBalance} onValueChange={setInitialBalance} />
      </div>
      <ColorIconPicker color={color} icon={icon} onColor={setColor} onIcon={setIcon} />
      <Button type="submit" loading={pending} className="w-full">
        {t("Create account")}
      </Button>
    </form>
  );
}

function EditAccountForm({
  account,
  locale,
  pending,
  onSubmit,
  onAdjustBalance,
}: {
  account: AccountDTO;
  locale: string;
  pending: boolean;
  onSubmit: (input: { name: string; type: string; color: string; icon: string }) => void;
  onAdjustBalance: (amount: string) => void;
}) {
  const { t } = useI18n();
  const [name, setName] = useState(account.name);
  const [type, setType] = useState<string>(account.type);
  const [color, setColor] = useState(account.color);
  const [icon, setIcon] = useState(account.icon);
  const [balance, setBalance] = useState("");

  return (
    <div className="flex flex-col gap-4">
      <form
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          onSubmit({ name, type, color, icon });
        }}
        className="flex flex-col gap-4"
        noValidate
      >
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="edit-name">{t("Name")}</Label>
          <Input id="edit-name" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="edit-type">{t("Type")}</Label>
          <Select id="edit-type" value={type} onChange={(e) => setType(e.target.value)}>
            {Object.entries(TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {t(label)}
              </option>
            ))}
          </Select>
        </div>
        <ColorIconPicker color={color} icon={icon} onColor={setColor} onIcon={setIcon} />
        <Button type="submit" loading={pending} className="w-full">
          {t("Save changes")}
        </Button>
      </form>
      <form
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          onAdjustBalance(balance);
        }}
        className="flex flex-col gap-2 border-t-2 border-border pt-4"
        noValidate
      >
        <Label htmlFor="edit-balance">{t("Adjust initial balance ({currency})", { currency: account.currency })}</Label>
        <div className="flex gap-2">
          <MoneyInput id="edit-balance" locale={locale} required placeholder={t("New initial balance")} value={balance} onValueChange={setBalance} />
          <Button type="submit" variant="secondary" loading={pending}>
            {t("Adjust")}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          {t("Currency cannot be changed after creation. Current balance stays derived from history.")}
        </p>
      </form>
    </div>
  );
}

function ColorIconPicker({
  color,
  icon,
  onColor,
  onIcon,
}: {
  color: string;
  icon: string;
  onColor: (c: string) => void;
  onIcon: (i: string) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-bold">{t("Color & icon")}</span>
      <div className="flex flex-wrap gap-2">
        {COLOR_TOKENS.map((token) => (
          <button
            key={token}
            type="button"
            aria-label={t("Color {name}", { name: t(token) })}
            aria-pressed={color === token}
            onClick={() => onColor(token)}
            className={`size-9 rounded-sm border-2 border-border ${COLOR_CLASSES[token]} ${color === token ? "shadow-sm ring-2 ring-foreground ring-offset-2" : ""}`}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {ACCOUNT_ICONS.map((name) => {
          return (
            <button
              key={name}
              type="button"
              aria-label={t("Icon {name}", { name: isMessageKey(name) ? t(name) : name })}
              aria-pressed={icon === name}
              onClick={() => onIcon(name)}
              className={`flex size-11 items-center justify-center rounded-sm border-2 border-border ${icon === name ? "bg-primary shadow-sm" : "bg-surface hover:bg-muted"}`}
            >
              <DynamicIcon name={name} className="size-5" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

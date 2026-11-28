import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUserId } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { accountBalances } from "@/lib/domain/balances";
import { reportingTotals } from "@/lib/domain/reporting";
import { startOfMonth, endOfMonth, todayInTimezone } from "@/lib/domain/dates";
import { listTransactions } from "@/lib/services/transactions";
import { toTransactionDTO } from "@/lib/services/dto";
import { getLanguage } from "@/lib/i18n/server";
import { enumLabel, getTranslator } from "@/lib/i18n";
import { MoneyText } from "@/components/ui/money-text";
import { TransactionRow } from "@/components/transactions/transaction-row";

export const instant = false;

export default async function AccountPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ cursor?: string }> }) {
  const language = await getLanguage();
  const t = getTranslator(language);
  const userId = await requireUserId();
  const { id } = await params;
  const { cursor } = await searchParams;
  const account = await prisma.account.findFirst({ where: { id, userId } });
  if (!account) notFound();
  const [user, entries, history] = await Promise.all([prisma.user.findUniqueOrThrow({ where: { id: userId } }), prisma.transaction.findMany({ where: { userId, OR: [{ accountId: id }, { toAccountId: id }] } }), listTransactions(userId, { accountId: id, cursor })]);
  const today = todayInTimezone(user.timezone);
  const totals = reportingTotals(entries.filter((entry) => entry.accountId === id), startOfMonth(today), endOfMonth(today), account.currency, []);
  const balance = accountBalances([account], entries).get(id) ?? account.initialBalanceMinor;
  return <main className="mx-auto w-full max-w-5xl p-4 md:p-8">
    <Link href="/accounts" className="font-bold underline">{t("Accounts")}</Link><h1 className="mt-4 break-words font-display text-3xl font-bold">{account.name}</h1>
    <p className="mt-2">{enumLabel(account.type, t)} · {account.currency}{account.archivedAt ? ` · ${t("Archived")}` : ""}</p>
    <section className="mt-6 grid gap-4 sm:grid-cols-3">{[{ label: t("Balance"), amount: balance }, { label: t("Income this month (excluding transfers)"), amount: totals.income }, { label: t("Expenses this month (excluding transfers)"), amount: totals.expenses }].map((item) => <div key={item.label} className="min-w-0 rounded-sm border-2 border-border bg-surface p-4 shadow-md"><h2 className="text-sm font-bold">{item.label}</h2><p className="mt-2 break-words text-2xl"><MoneyText minor={item.amount?.toString() ?? "0"} currency={account.currency} locale={user.locale} /></p></div>)}</section>
    <h2 className="mt-8 font-display text-xl font-bold">{t("Transaction history")}</h2>
    <ul className="mt-4 divide-y-2 divide-border">{history.items.map((entry) => <li className="py-3" key={entry.id}><TransactionRow transaction={toTransactionDTO(entry)} locale={user.locale} language={language} /></li>)}</ul>
    {history.items.length === 0 && <p className="mt-4">{t("No transactions yet.")}</p>}
    {history.nextCursor && <Link className="mt-4 inline-flex min-h-11 items-center font-bold underline" href={`/accounts/${id}?cursor=${history.nextCursor}`}>{t("Next 25 transactions")}</Link>}
  </main>;
}

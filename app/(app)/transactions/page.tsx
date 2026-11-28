import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { listTransactions } from "@/lib/services/transactions";
import { toAccountDTO, toCategoryDTO, toTransactionDTO } from "@/lib/services/dto";
import { TransactionsView } from "@/components/transactions/transactions-view";
import { getTranslations } from "@/lib/i18n/server";

export const instant = false;

export default async function TransactionsPage() {
  const t = await getTranslations();
  const session = await getSession();
  const userId = session!.user.id;

  const [user, accounts, categories, list, recentExpenses] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId } }),
    prisma.account.findMany({ where: { userId }, orderBy: { createdAt: "asc" } }),
    prisma.category.findMany({ where: { userId, archivedAt: null }, orderBy: { createdAt: "asc" } }),
    listTransactions(userId, {}),
    prisma.transaction.findMany({
      where: { userId, type: "EXPENSE", amountMinor: { gt: 0 } },
      orderBy: [{ transactionDate: "desc" }, { id: "desc" }],
      take: 10,
      include: { account: true, category: true },
    }),
  ]);

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 p-4 md:p-8">
      <h1 className="font-display text-3xl font-bold">{t("Transactions")}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {t("Every record of your money.")}
        <span className="hidden md:inline"> {t("Press N to add one fast.")}</span>
      </p>
      <div className="mt-6">
        <TransactionsView
          key={list.items.map((item) => `${item.id}:${item.updatedAt.toISOString()}`).join("|")}
          initialItems={list.items.map(toTransactionDTO)}
          initialCursor={list.nextCursor}
          accounts={accounts.map(toAccountDTO)}
          categories={categories.map(toCategoryDTO)}
          defaultAccountId={user.defaultAccountId}
          recentExpenses={recentExpenses.map(toTransactionDTO)}
          locale={user.locale}
          timezone={user.timezone}
        />
      </div>
    </main>
  );
}

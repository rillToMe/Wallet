import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { accountBalances } from "@/lib/domain/balances";
import { toAccountDTO } from "@/lib/services/dto";
import { AccountsManager } from "@/components/accounts/accounts-manager";
import { getTranslations } from "@/lib/i18n/server";

export const instant = false;

export default async function AccountsPage() {
  const t = await getTranslations();
  const session = await getSession();
  const userId = session!.user.id;

  const [user, accounts, entries] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId } }),
    prisma.account.findMany({ where: { userId }, orderBy: { createdAt: "asc" } }),
    prisma.transaction.findMany({
      where: { userId },
      select: { type: true, amountMinor: true, accountId: true, toAccountId: true, toAmountMinor: true },
    }),
  ]);

  const balances = accountBalances(accounts, entries);
  const balanceMap: Record<string, string> = {};
  for (const account of accounts) {
    balanceMap[account.id] = (balances.get(account.id) ?? account.initialBalanceMinor).toString();
  }

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 p-4 md:p-8">
      <h1 className="font-display text-3xl font-bold">{t("Accounts")}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {t("Where your money lives. Balances are computed from your transaction history.")}
      </p>
      <div className="mt-6">
        <AccountsManager
          accounts={accounts.map(toAccountDTO)}
          balances={balanceMap}
          defaultAccountId={user.defaultAccountId}
          locale={user.locale}
        />
      </div>
    </main>
  );
}

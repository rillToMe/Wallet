import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { toAccountDTO, toCategoryDTO, toTransactionDTO } from "@/lib/services/dto";
import { Sidebar } from "@/components/shell/sidebar";
import { BottomNav } from "@/components/shell/bottom-nav";
import { QuickAddProvider } from "@/components/transactions/quick-add";

// Session-gated routes block on the server (Next 16 instant-navigation opt-out).
export const instant = false;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");

  const user = await prisma.user.findUniqueOrThrow({ where: { id: session.user.id } });
  if (!user.onboardingCompleted) redirect("/onboarding");

  const [accounts, categories, recentExpenses] = await Promise.all([
    prisma.account.findMany({
      where: { userId: user.id, archivedAt: null },
      orderBy: { createdAt: "asc" },
    }),
    prisma.category.findMany({
      where: { userId: user.id, archivedAt: null },
      orderBy: { createdAt: "asc" },
    }),
    prisma.transaction.findMany({
      where: { userId: user.id, type: "EXPENSE", amountMinor: { gt: 0 } },
      orderBy: [{ transactionDate: "desc" }, { id: "desc" }],
      take: 10,
      include: { account: true, category: true },
    }),
  ]);

  return (
    <QuickAddProvider
      accounts={accounts.map(toAccountDTO)}
      categories={categories.map(toCategoryDTO)}
      defaultAccountId={user.defaultAccountId}
      recentExpenses={recentExpenses.map(toTransactionDTO)}
    >
      <div className="flex min-h-dvh">
        <Sidebar userName={user.name} />
        <div className="flex min-w-0 flex-1 flex-col pb-24 md:pb-0">{children}</div>
      </div>
      <BottomNav />
    </QuickAddProvider>
  );
}
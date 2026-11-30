import { redirect } from "next/navigation";
import { after } from "next/server";
import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { toAccountDTO, toCategoryDTO, toTransactionDTO } from "@/lib/services/dto";
import { Sidebar } from "@/components/shell/sidebar";
import { BottomNav } from "@/components/shell/bottom-nav";
import { QuickAddProvider } from "@/components/transactions/quick-add";
import { UserAvatar } from "@/components/ui/user-avatar";
import { cleanupStoredFiles } from "@/lib/storage/files";
import { isStorageConfigured } from "@/lib/storage/r2";
import { getTranslations } from "@/lib/i18n/server";

// Session-gated routes block on the server (Next 16 instant-navigation opt-out).
export const instant = false;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations();
  const session = await getSession();
  if (!session) redirect("/login");

  const user = await prisma.user.findUniqueOrThrow({ where: { id: session.user.id } });
  if (!user.onboardingCompleted) redirect("/onboarding");

  if (isStorageConfigured()) after(async () => {
    try { await cleanupStoredFiles(); }
    catch { console.error("[storage] Background cleanup unavailable; pending files remain queued."); }
  });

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
    <div data-theme={user.theme.toLowerCase()} className="flex min-h-dvh bg-background text-foreground">
      <QuickAddProvider
        accounts={accounts.map(toAccountDTO)}
        categories={categories.map(toCategoryDTO)}
        defaultAccountId={user.defaultAccountId}
        recentExpenses={recentExpenses.map(toTransactionDTO)}
        timezone={user.timezone}
        locale={user.locale}
      >
        <Sidebar userName={user.name} userImage={user.image} />
        <div className="flex min-w-0 flex-1 flex-col pb-24 md:pb-0">
          <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-4 border-b-2 border-border bg-background px-4 py-2 md:hidden">
            <Link href="/dashboard" className="inline-flex min-h-11 items-center font-display text-xl font-bold">Dompetin</Link>
            <Link href="/profile" aria-label={t("Open profile for {name}", { name: user.name })} className="rounded-full focus-visible:outline-offset-4"><UserAvatar name={user.name} image={user.image} /></Link>
          </header>
          {children}
        </div>
        <BottomNav />
      </QuickAddProvider>
    </div>
  );
}

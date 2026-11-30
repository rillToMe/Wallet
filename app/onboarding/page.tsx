import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { OnboardingForm } from "./form";
import { getTranslations } from "@/lib/i18n/server";

export const instant = false;

export default async function OnboardingPage() {
  const t = await getTranslations();
  const session = await getSession();
  if (!session) redirect("/login");
  const user = await prisma.user.findUniqueOrThrow({ where: { id: session.user.id } });
  if (user.onboardingCompleted) redirect("/dashboard");

  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 inline-block rounded-md border-[3px] border-border bg-primary px-4 py-2 shadow-md">
          <span className="font-display text-2xl font-bold">Dompetin</span>
        </div>
        <h1 className="font-display text-3xl font-bold">{t("Set up your money")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("Three quick answers and you are tracking. You can change all of this later.")}
        </p>
        <div className="mt-6">
          <OnboardingForm defaultCurrency={user.baseCurrency} defaultTimezone={user.timezone} locale={user.locale} />
        </div>
      </div>
    </main>
  );
}

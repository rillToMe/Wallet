import Link from "next/link";
import { requireUserId } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { isStorageConfigured } from "@/lib/storage/r2";
import { ProfilePhotoForm } from "@/components/profile/profile-photo-form";
import { ActionForm } from "@/components/ui/action-form";
import { Field } from "@/components/ui/field";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { saveProfileAction } from "./actions";
import { getTranslations } from "@/lib/i18n/server";

export const instant = false;

export default async function ProfilePage() {
  const t = await getTranslations();
  const user = await prisma.user.findUniqueOrThrow({ where: { id: await requireUserId() }, select: { name: true, email: true, image: true } });

  return (
    <main className="mx-auto w-full max-w-2xl p-4 md:p-8">
      <h1 className="font-display text-3xl font-bold">{t("Profile")}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{t("Manage your photo and personal details.")}</p>
      <section className="mt-6 rounded-sm border-2 border-border bg-surface p-4 shadow-md md:p-5">
        <ProfilePhotoForm name={user.name} image={user.image} uploadEnabled={isStorageConfigured()} />
      </section>
      <section className="mt-6 rounded-sm border-2 border-border bg-surface p-4 shadow-md md:p-5">
        <h2 className="mb-4 font-display text-xl font-bold">{t("Personal details")}</h2>
        <ActionForm action={saveProfileAction} label={t("Save profile")}>
          <Field label={t("Name")} name="name" autoComplete="name" placeholder={t("Your name")} required maxLength={80} defaultValue={user.name} />
          <Field label={t("Email")} name="email" type="email" autoComplete="email" placeholder="you@example.com" required maxLength={254} defaultValue={user.email} />
        </ActionForm>
      </section>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4"><Link href="/settings" className="inline-flex min-h-11 items-center font-bold underline">{t("App settings")}</Link><SignOutButton /></div>
    </main>
  );
}

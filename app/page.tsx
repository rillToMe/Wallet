import type { Metadata } from "next";
import { getSession } from "@/lib/auth/session";
import { getLanguage, getTranslations } from "@/lib/i18n/server";
import { LandingPage } from "@/components/landing/landing-page";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  const title = t("Dompetin - know what you can spend today");
  const description = t("Track your money, set your daily spending limit, and plan until your next income. Personal finance for students, interns, and everyday life.");
  return {
    title,
    description,
    openGraph: { title, description, siteName: "Dompetin", type: "website" },
  };
}

export default async function Page() {
  const [language, session] = await Promise.all([getLanguage(), getSession()]);
  return <LandingPage language={language} signedIn={Boolean(session)} />;
}

import type { Metadata } from "next";
import { Space_Grotesk, DM_Sans } from "next/font/google";
import "./globals.css";
import { getLanguage, getTranslations } from "@/lib/i18n/server";
import { LanguageProvider } from "@/components/i18n/language-provider";

export const instant = false;

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["500", "700"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return {
    title: "Dompetin",
    description: t("Personal financial control center: track money, control budgets, and know exactly what you can safely spend today."),
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const language = await getLanguage();
  return (
    <html
      lang={language}
      className={`${spaceGrotesk.variable} ${dmSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col"><LanguageProvider language={language}>{children}</LanguageProvider></body>
    </html>
  );
}

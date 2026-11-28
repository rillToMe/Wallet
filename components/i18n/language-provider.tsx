"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { getTranslator, type Language } from "@/lib/i18n";

const LanguageContext = createContext<Language | null>(null);

export function LanguageProvider({ language, children }: { language: Language; children: ReactNode }) {
  return <LanguageContext.Provider value={language}>{children}</LanguageContext.Provider>;
}

export function useI18n() {
  const language = useContext(LanguageContext);
  if (language === null) throw new Error("LanguageProvider is required");
  const t = useMemo(() => getTranslator(language), [language]);
  return { language, t };
}

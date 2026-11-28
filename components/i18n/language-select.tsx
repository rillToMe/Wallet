"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CircleAlert } from "lucide-react";
import { setLanguageAction } from "@/app/language-actions";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useI18n } from "./language-provider";

export function LanguageSelect() {
  const { language, t } = useI18n();
  const id = useId();
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  const router = useRouter();
  return <div className="flex min-w-0 flex-col gap-1.5">
    <Label htmlFor={id}>{t("Language")}</Label>
    <Select id={id} value={language} disabled={pending} aria-busy={pending} aria-describedby={failed ? `${id}-error` : undefined} onChange={(event) => {
      const next = event.target.value;
      setFailed(false);
      startTransition(async () => {
        try {
          const result = await setLanguageAction(next);
          if (!result.ok) { setFailed(true); return; }
          router.refresh();
        } catch { setFailed(true); }
      });
    }}><option value="id" lang="id">Bahasa Indonesia</option><option value="en" lang="en">English</option></Select>
    {failed && <p id={`${id}-error`} role="alert" className="flex items-start gap-2 text-sm"><CircleAlert className="size-5 shrink-0" aria-hidden />{t("Could not change language. Please try again.")}</p>}
  </div>;
}

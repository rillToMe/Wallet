"use client";

import { useState, type ReactNode, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CircleAlert, CircleCheck } from "lucide-react";
import { Button } from "./button";
import { Modal } from "./modal";
import type { MutationResult } from "@/lib/services/mutation";
import { useI18n } from "@/components/i18n/language-provider";
import type { Language } from "@/lib/i18n";

export function ActionForm({ action, children, label, reset = false, danger = false }: { action: (form: FormData) => Promise<MutationResult<unknown>>; children?: ReactNode; label?: string; reset?: boolean; danger?: boolean }) {
  const { language, t } = useI18n();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string; language: Language } | null>(null);
  const router = useRouter();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    setPending(true);
    setMessage(null);
    try {
      const result = await action(new FormData(form));
      setMessage({ ok: result.ok, text: result.ok ? "" : result.error, language });
      if (result.ok) { if (reset) form.reset(); router.refresh(); }
    } catch { setMessage({ ok: false, text: t("Request failed. Your changes were not confirmed. Please try again."), language }); }
    finally { setPending(false); }
  }
  return <form onSubmit={submit} className="flex min-w-0 flex-col gap-4">{children}{message && (message.ok || message.language === language) && <p role={message.ok ? "status" : "alert"} className="flex items-start gap-2 break-words text-sm font-medium">{message.ok ? <CircleCheck className="size-5 shrink-0" aria-hidden /> : <CircleAlert className="size-5 shrink-0" aria-hidden />}{message.ok ? t("Saved.") : message.text}</p>}<Button type="submit" loading={pending} variant={danger ? "danger" : "primary"}>{label ?? t("Save")}</Button></form>;
}

export function ConfirmAction({ action, label, description }: { action: (form: FormData) => Promise<MutationResult<unknown>>; label: string; description: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return <><Button variant="danger" onClick={() => setOpen(true)}>{label}</Button><Modal open={open} onClose={() => setOpen(false)} title={label}><p className="mb-4 text-sm">{description}</p><ActionForm action={async (form) => { const result = await action(form); if (result.ok) setOpen(false); return result; }} label={label} danger /><Button className="mt-3" variant="secondary" onClick={() => setOpen(false)}>{t("Cancel")}</Button></Modal></>;
}

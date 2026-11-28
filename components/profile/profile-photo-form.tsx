"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Loader2, CircleAlert, CircleCheck } from "lucide-react";
import { UserAvatar } from "@/components/ui/user-avatar";
import { MAX_PROFILE_PHOTO_BYTES, PROFILE_PHOTO_TYPES } from "@/lib/profile-photo";
import { uploadProfilePhotoAction } from "@/app/(app)/profile/actions";
import { useI18n } from "@/components/i18n/language-provider";
import type { Language } from "@/lib/i18n";

export function ProfilePhotoForm({ name, image, uploadEnabled }: { name: string; image: string | null; uploadEnabled: boolean }) {
  const { language, t } = useI18n();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string; language: Language } | null>(null);

  async function changePhoto(file: File | undefined) {
    if (!file || pending) return;
    setMessage(null);
    if (!PROFILE_PHOTO_TYPES.includes(file.type) || file.size === 0 || file.size > MAX_PROFILE_PHOTO_BYTES) {
      setMessage({ ok: false, text: t("Choose a JPG, PNG or WebP photo, up to 2 MB."), language });
      return;
    }
    const data = new FormData();
    data.set("photo", file);
    setPending(true);
    try {
      const result = await uploadProfilePhotoAction(data);
      if (!result.ok) { setMessage({ ok: false, text: result.error, language }); return; }
      setMessage({ ok: true, text: "", language });
      router.refresh();
    } catch { setMessage({ ok: false, text: t("Could not save your photo. Please try again."), language }); }
    finally { setPending(false); }
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex items-center gap-4">
        <button type="button" aria-label={t("Change profile photo")} aria-describedby="photo-help" aria-busy={pending} disabled={!uploadEnabled || pending} onClick={() => input.current?.click()} className="group relative shrink-0 cursor-pointer rounded-full focus-visible:outline-offset-4 disabled:cursor-not-allowed [scrollbar-gutter:auto]">
          <UserAvatar name={name} image={image} className="size-24" />
          {uploadEnabled && <span aria-hidden className={`pointer-events-none absolute inset-0.5 flex items-center justify-center rounded-full bg-primary-foreground/60 text-primary transition-opacity duration-150 [scrollbar-gutter:auto] ${pending ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-100"}`}>
            {pending ? <Loader2 className="size-7 shrink-0 animate-spin [scrollbar-gutter:auto]" /> : <Pencil className="size-7 shrink-0 [scrollbar-gutter:auto]" />}
          </span>}
        </button>
        <div className="min-w-0"><h2 className="font-display text-xl font-bold">{t("Profile photo")}</h2><p id="photo-help" className="mt-1 text-sm text-muted-foreground">{t("JPG, PNG or WebP. Maximum 2 MB.")}</p></div>
      </div>
      <input ref={input} name="photo" type="file" accept={PROFILE_PHOTO_TYPES.join(",")} aria-label={t("Profile photo file")} hidden disabled={!uploadEnabled || pending} onChange={(event) => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        void changePhoto(file);
      }} />
      {!uploadEnabled && <p className="text-sm text-muted-foreground">{t("Photo upload is temporarily unavailable. You can still update your name and email.")}</p>}
      {pending ? <p role="status" className="text-sm">{t("Uploading photo…")}</p> : message && (message.ok || message.language === language) && <p role={message.ok ? "status" : "alert"} className="flex items-start gap-2 text-sm">{message.ok ? <CircleCheck className="size-5 shrink-0" aria-hidden /> : <CircleAlert className="size-5 shrink-0" aria-hidden />}{message.ok ? t("Profile photo updated.") : message.text}</p>}
    </div>
  );
}

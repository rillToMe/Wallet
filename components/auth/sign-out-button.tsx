"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/i18n/language-provider";

export function SignOutButton({ collapseLabel = false }: { collapseLabel?: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  async function signOut() {
    setPending(true);
    setError(false);
    try {
      const result = await authClient.signOut();
      if (result.error) { setError(true); return; }
      router.push("/login");
      router.refresh();
    } catch { setError(true); }
    finally { setPending(false); }
  }

  return <div><Button type="button" variant="ghost" className="w-full lg:justify-start" aria-label={t("Log out")} loading={pending} onClick={signOut}><LogOut className="size-5 shrink-0" aria-hidden /><span className={collapseLabel ? "hidden lg:inline" : ""}>{t("Log out")}</span></Button>{error && <p role="alert" className="mt-2 text-sm">{t("Could not log out. Please try again.")}</p>}</div>;
}

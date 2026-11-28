"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CircleAlert } from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { useI18n } from "@/components/i18n/language-provider";
import { LanguageSelect } from "@/components/i18n/language-select";
import type { MessageKey } from "@/lib/i18n";

export function RegisterForm() {
  const { t } = useI18n();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<MessageKey | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (pending) return;
    setError(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setPending(true);
    try {
      const result = await authClient.signUp.email({ name, email, password });
      if (result.error) {
        setError(result.error.code?.startsWith("USER_ALREADY_EXISTS") ? "This email is already registered. Log in or use another email." : result.error.status === 429 ? "Too many requests. Please try again later." : "Registration failed.");
        setPending(false);
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Request failed. Your changes were not confirmed. Please try again.");
      setPending(false);
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 inline-block rounded-md border-[3px] border-border bg-primary px-4 py-2 shadow-md">
          <span className="font-display text-2xl font-bold">Dompetin</span>
        </div>
        <Card>
          <h1 className="font-display text-2xl font-bold">{t("Create user account")}</h1>
          <div className="mt-4"><LanguageSelect /></div>
          <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-4" noValidate>
            {error && (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-sm border-2 border-danger bg-surface p-3 text-sm font-medium"
              >
                <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                  {t(error)}
              </p>
            )}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="name">{t("Name")}</Label>
              <Input
                id="name"
                autoComplete="name"
                required
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email">{t("Email")}</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="password">{t("Password")}</Label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">{t("At least 8 characters.")}</p>
            </div>
            <Button type="submit" loading={pending} className="w-full">
              {t("Register")}
            </Button>
          </form>
          <p className="mt-4 text-sm text-muted-foreground">
            {t("Already registered?")}{" "}
            <Link href="/login" className="font-bold text-foreground underline decoration-2">
              {t("Log in")}
            </Link>
          </p>
        </Card>
      </div>
    </main>
  );
}

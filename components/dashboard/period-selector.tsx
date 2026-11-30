"use client";

import { useRouter } from "next/navigation";
import { SegmentedControl } from "@/components/ui/segmented";
import type { PeriodPreset } from "@/lib/services/dashboard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/i18n/language-provider";

export function PeriodSelector({ value }: { value: PeriodPreset }) {
  const { t } = useI18n();
  const router = useRouter();
  return (
    <div className="flex max-w-full flex-col gap-3"><SegmentedControl
      ariaLabel={t("Home period")}
      value={value}
      onChange={(v) => router.replace(v === "this-month" ? "/dashboard" : `/dashboard?period=${v}`)}
      options={[
        { value: "this-month", label: t("This month") },
        { value: "last-month", label: t("Last month") },
        { value: "last-30d", label: t("Last 30 days") },
      ]}
    /><details><summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold">{t("Custom date range")}</summary><form className="flex flex-wrap gap-2" action="/dashboard"><input type="hidden" name="period" value="custom" /><label className="flex min-w-0 flex-1 flex-col gap-1 text-sm">{t("From")}<Input type="date" name="from" required /></label><label className="flex min-w-0 flex-1 flex-col gap-1 text-sm">{t("To")}<Input type="date" name="to" required /></label><Button type="submit">{t("Apply")}</Button></form></details></div>
  );
}

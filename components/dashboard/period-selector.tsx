"use client";

import { useRouter } from "next/navigation";
import { SegmentedControl } from "@/components/ui/segmented";
import type { PeriodPreset } from "@/lib/services/dashboard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function PeriodSelector({ value }: { value: PeriodPreset }) {
  const router = useRouter();
  return (
    <div className="flex max-w-full flex-col gap-3"><SegmentedControl
      ariaLabel="Dashboard period"
      value={value}
      onChange={(v) => router.replace(v === "this-month" ? "/" : `/?period=${v}`)}
      options={[
        { value: "this-month", label: "This month" },
        { value: "last-month", label: "Last month" },
        { value: "last-30d", label: "Last 30 days" },
      ]}
    /><details><summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold">Custom date range</summary><form className="flex flex-wrap gap-2" action="/"><input type="hidden" name="period" value="custom" /><label className="flex min-w-0 flex-1 flex-col gap-1 text-sm">From<Input type="date" name="from" required /></label><label className="flex min-w-0 flex-1 flex-col gap-1 text-sm">To<Input type="date" name="to" required /></label><Button type="submit">Apply</Button></form></details></div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { SegmentedControl } from "@/components/ui/segmented";
import type { PeriodPreset } from "@/lib/services/dashboard";

export function PeriodSelector({ value }: { value: PeriodPreset }) {
  const router = useRouter();
  return (
    <SegmentedControl
      ariaLabel="Dashboard period"
      value={value}
      onChange={(v) => router.replace(v === "this-month" ? "/" : `/?period=${v}`)}
      options={[
        { value: "this-month", label: "This month" },
        { value: "last-month", label: "Last month" },
        { value: "last-30d", label: "Last 30 days" },
      ]}
    />
  );
}
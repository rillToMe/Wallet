import { CalendarX, CircleCheck, CircleHelp, Flame, OctagonAlert, Timer, TriangleAlert } from "lucide-react";
import { createElement } from "react";
import { getTranslator, type Language } from "@/lib/i18n";

const STATUSES = {
  "on-track": { label: "On track", icon: CircleCheck, color: "bg-success" },
  warning: { label: "Warning", icon: TriangleAlert, color: "bg-warning" },
  high: { label: "High", icon: Flame, color: "bg-warning" },
  over: { label: "Over", icon: OctagonAlert, color: "bg-danger" },
  critical: { label: "Critical", icon: OctagonAlert, color: "bg-danger" },
  "at-risk": { label: "At risk", icon: Timer, color: "bg-danger" },
  "over-today": { label: "Over today", icon: CalendarX, color: "bg-warning" },
  unavailable: { label: "N/A", icon: CircleHelp, color: "bg-muted" },
} as const;

export function StatusChip({ status, language }: { status: string; language: Language }) {
  const t = getTranslator(language);
  const item = STATUSES[status as keyof typeof STATUSES] ?? STATUSES.unavailable;
  return <span className={`inline-flex min-h-8 items-center gap-2 rounded-sm border-2 border-border px-2 py-1 text-xs font-bold uppercase shadow-sm ${item.color} ${item === STATUSES.unavailable ? "text-foreground" : "text-primary-foreground"}`}>{createElement(item.icon, { className: "size-4", "aria-hidden": true })}{t(item.label)}</span>;
}

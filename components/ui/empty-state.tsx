import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-sm border-2 border-dashed border-border bg-muted p-8 text-center">
      <div className="flex size-16 items-center justify-center rounded-sm border-2 border-border bg-primary shadow-sm">
        <Icon className="size-8" aria-hidden />
      </div>
      <h3 className="mt-4 font-display text-xl font-medium">{title}</h3>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
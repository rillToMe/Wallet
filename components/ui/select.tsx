import type { SelectHTMLAttributes } from "react";

export function Select({
  className = "",
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`h-11 w-full rounded-sm border-2 border-border bg-surface px-3 text-base text-foreground ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}
import type { HTMLAttributes } from "react";

export function Card({
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-sm border-2 border-border bg-surface p-5 shadow-md ${className}`}
      {...props}
    />
  );
}

export function HeroCard({
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-md border-[3px] border-border bg-primary p-5 shadow-lg ${className}`}
      {...props}
    />
  );
}
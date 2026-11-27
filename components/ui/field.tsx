import type { InputHTMLAttributes, ReactNode } from "react";
import { Input } from "./input";
import { MoneyInput, type MoneyInputProps } from "./money-input";

export function Field({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <label className="flex min-w-0 flex-col gap-1.5 text-sm font-bold"><span>{label}</span><Input {...props} /></label>;
}

export function FieldGroup({ label, children }: { label: string; children: ReactNode }) {
  return <label className="flex min-w-0 flex-col gap-1.5 text-sm font-bold"><span>{label}</span>{children}</label>;
}

export function MoneyField({ label, ...props }: MoneyInputProps & { label: string }) {
  return <label className="flex min-w-0 flex-col gap-1.5 text-sm font-bold"><span>{label}</span><MoneyInput {...props} /></label>;
}

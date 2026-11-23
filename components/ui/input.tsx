import { forwardRef, type InputHTMLAttributes } from "react";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ invalid = false, className = "", ...props }, ref) => (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={`h-11 w-full rounded-sm border-2 bg-surface px-4 text-base text-foreground placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:bg-muted ${invalid ? "border-danger" : "border-border"} ${className}`}
      {...props}
    />
  ),
);

Input.displayName = "Input";
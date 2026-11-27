"use client";

import { forwardRef, useEffect, useRef, useState } from "react";
import { Input, type InputProps } from "@/components/ui/input";
import { formatMoneyInput, parseMoneyInput, moneyInputCaret } from "@/lib/money-input";

export type MoneyInputProps = Omit<InputProps, "value" | "defaultValue" | "onChange" | "type" | "inputMode"> & {
  locale?: string;
} & (
  | { value: string; onValueChange: (value: string) => void; defaultValue?: never }
  | { value?: never; defaultValue?: string; onValueChange?: (value: string) => void }
);

export const MoneyInput = forwardRef<HTMLInputElement, MoneyInputProps>(
  ({ value, defaultValue = "", onValueChange, locale = "id-ID", name, className = "", ...props }, ref) => {
    const [internalValue, setInternalValue] = useState(defaultValue);
    const inputRef = useRef<HTMLInputElement>(null);
    const currentValue = value ?? internalValue;

    useEffect(() => {
      if (value !== undefined) return;
      const form = inputRef.current?.form;
      if (!form) return;
      function reset(event: Event) {
        queueMicrotask(() => {
          if (!event.defaultPrevented) setInternalValue(defaultValue);
        });
      }
      form.addEventListener("reset", reset);
      return () => form.removeEventListener("reset", reset);
    }, [defaultValue, value, props.form]);

    return (
      <>
        <Input
          {...props}
          ref={(input) => {
            inputRef.current = input;
            if (typeof ref === "function") return ref(input);
            if (ref) ref.current = input;
          }}
          className={`min-w-0 font-display font-bold tabular-nums ${className}`}
          type="text"
          inputMode="decimal"
          value={formatMoneyInput(currentValue, locale)}
          onChange={(event) => {
            const input = event.currentTarget;
            const nextValue = parseMoneyInput(input.value, locale);
            if (nextValue === null) return;
            const formatted = formatMoneyInput(nextValue, locale);
            const caret = moneyInputCaret(input.value, input.selectionStart ?? input.value.length, formatted, locale);
            if (value === undefined) setInternalValue(nextValue);
            onValueChange?.(nextValue);
            requestAnimationFrame(() => {
              if (document.activeElement === input) input.setSelectionRange(caret, caret);
            });
          }}
        />
        {name && <input type="hidden" name={name} value={currentValue} disabled={props.disabled} form={props.form} />}
      </>
    );
  },
);

MoneyInput.displayName = "MoneyInput";

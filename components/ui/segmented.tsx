"use client";

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="flex min-w-0 max-w-full rounded-sm border-2 border-border bg-surface p-1"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`min-h-11 min-w-0 flex-1 rounded-sm px-1 py-1 text-sm font-bold transition-colors sm:px-3 ${
            value === option.value
              ? "border-2 border-border bg-primary text-primary-foreground shadow-sm"
              : "border-2 border-transparent text-muted-foreground hover:bg-muted"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

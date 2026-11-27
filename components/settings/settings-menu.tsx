"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

export function SettingsMenu({ children }: { children: ReactNode }) {
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function revealSection() {
      const section = document.getElementById(window.location.hash.slice(1));
      if (!(section instanceof HTMLDetailsElement) || !menu.current?.contains(section)) return;
      section.open = true;
      requestAnimationFrame(() => section.scrollIntoView({ block: "start" }));
    }

    revealSection();
    window.addEventListener("hashchange", revealSection);
    return () => window.removeEventListener("hashchange", revealSection);
  }, []);

  return <div ref={menu} className="mt-6 divide-y-2 divide-border rounded-sm border-2 border-border bg-surface shadow-md">{children}</div>;
}

export function SettingsSection({ id, title, description, icon, danger = false, children }: {
  id: string;
  title: string;
  description: string;
  icon: ReactNode;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <details id={id} name="settings-sections" className="group min-w-0 scroll-mt-24 first:rounded-t-sm last:rounded-b-sm md:scroll-mt-6">
      <summary
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-description`}
        aria-controls={`${id}-content`}
        className="grid min-h-11 cursor-pointer list-none grid-cols-[44px_minmax(0,1fr)_20px] items-center gap-x-3 gap-y-1 rounded-sm p-4 hover:bg-muted group-open:bg-muted md:gap-x-4 md:p-5 [&::-webkit-details-marker]:hidden"
      >
        <span className={`row-span-2 flex size-11 items-center justify-center rounded-sm border-2 border-border ${danger ? "bg-danger text-danger-foreground" : "bg-muted group-open:bg-primary group-open:text-primary-foreground"}`}>{icon}</span>
        <h2 id={`${id}-title`} className="font-display text-lg font-bold">{title}</h2>
        <ChevronDown className="col-start-3 row-span-2 row-start-1 size-5 transition-transform duration-150 group-open:rotate-180" aria-hidden />
        <span id={`${id}-description`} className="col-start-2 text-sm text-muted-foreground">{description}</span>
      </summary>
      <div id={`${id}-content`} className="border-t-2 border-border p-4 md:p-5">{children}</div>
    </details>
  );
}

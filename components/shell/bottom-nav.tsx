"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus, Menu } from "lucide-react";
import { useState } from "react";
import { shippedNavItems } from "@/lib/nav";
import { Modal } from "@/components/ui/modal";
import { useQuickAdd } from "@/components/transactions/quick-add";
import { useI18n } from "@/components/i18n/language-provider";
import type { MessageKey } from "@/lib/i18n";

const PRIMARY = ["/dashboard", "/transactions", "/pkl"];

export function BottomNav() {
  const { t } = useI18n();
  const pathname = usePathname();
  const { openQuickAdd } = useQuickAdd();
  const [moreOpen, setMoreOpen] = useState(false);
  const items = shippedNavItems();
  const primary = items.filter((i) => PRIMARY.includes(i.href));
  const rest = items.filter((i) => !PRIMARY.includes(i.href));

  return (
    <>
      <nav
        aria-label={t("Primary mobile")}
        className="fixed inset-x-0 bottom-0 z-40 flex h-16 items-stretch border-t-[3px] border-border bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {primary.slice(0, 2).map((item) => (
          <NavLink key={item.href} item={item} active={pathname === item.href} />
        ))}
        <div className="relative flex flex-1 items-center justify-center">
          <button
            type="button"
            onClick={openQuickAdd}
            aria-label={t("Add transaction")}
            className="absolute -top-5 flex size-14 items-center justify-center rounded-full border-[3px] border-border bg-primary shadow-md active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
          >
            <Plus className="size-7" aria-hidden />
          </button>
        </div>
        {primary.slice(2, 3).map((item) => (
          <NavLink key={item.href} item={item} active={pathname === item.href} />
        ))}
        {rest.length > 0 ? (
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className="flex flex-1 flex-col items-center justify-center gap-0.5 text-xs font-bold text-muted-foreground"
          >
            <Menu className="size-5" aria-hidden />
            {t("More")}
          </button>
        ) : (
          <div className="flex-1" />
        )}
      </nav>
      <Modal open={moreOpen} onClose={() => setMoreOpen(false)} title={t("Menu")}>
        <ul className="flex flex-col gap-1">
          {rest.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setMoreOpen(false)}
                  className="flex h-11 items-center gap-3 rounded-sm border-2 border-transparent px-3 text-sm font-bold hover:bg-muted"
                >
                  <Icon className="size-5" aria-hidden />
                  {t(item.label)}
                </Link>
              </li>
            );
          })}
        </ul>
      </Modal>
    </>
  );
}

function NavLink({
  item,
  active,
}: {
  item: { href: string; label: MessageKey; icon: React.ComponentType<{ className?: string }> };
  active: boolean;
}) {
  const { t } = useI18n();
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`flex flex-1 flex-col items-center justify-center gap-0.5 text-xs font-bold ${
        active ? "text-foreground" : "text-muted-foreground"
      }`}
    >
      <span className={`flex size-7 items-center justify-center rounded-sm border-2 ${active ? "border-border bg-primary" : "border-transparent"}`}>
        <Icon className="size-4" />
      </span>
      {t(item.label)}
    </Link>
  );
}

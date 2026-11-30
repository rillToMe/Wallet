"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { shippedNavItems } from "@/lib/nav";
import { UserAvatar } from "@/components/ui/user-avatar";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { useI18n } from "@/components/i18n/language-provider";

export function Sidebar({ userName, userImage }: { userName: string; userImage: string | null }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const items = shippedNavItems();

  return (
    <aside className="sticky top-0 hidden h-dvh w-[72px] shrink-0 flex-col border-r-[3px] border-border bg-surface md:flex lg:w-[260px]">
      <div className="p-3 lg:p-4">
        <Link
          href="/dashboard"
          className="inline-block rounded-md border-[3px] border-border bg-primary px-2 py-1 shadow-md lg:px-4 lg:py-2"
        >
          <span className="font-display text-lg font-bold lg:text-2xl">
            <span className="lg:hidden">D</span>
            <span className="hidden lg:inline">Dompetin</span>
          </span>
        </Link>
      </div>
      <nav aria-label={t("Primary")} className="flex-1 px-2 lg:px-3">
        <ul className="flex flex-col gap-1">
          {items.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  title={t(item.label)}
                  className={`flex h-11 items-center justify-center gap-3 rounded-sm border-2 px-2 lg:justify-start lg:px-3 ${
                    active
                      ? "border-border bg-primary font-bold shadow-sm"
                      : "border-transparent hover:bg-muted"
                  }`}
                >
                  <Icon className="size-5 shrink-0" aria-hidden />
                  <span className="hidden text-sm lg:inline">{t(item.label)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="border-t-2 border-border p-2 lg:p-3">
        <Link href="/profile" aria-label={t("Open profile for {name}", { name: userName })} aria-current={pathname === "/profile" ? "page" : undefined} title={t("Profile")} className={`mb-2 flex min-h-11 min-w-0 items-center justify-center gap-3 rounded-sm border-2 p-1 lg:justify-start lg:px-2 ${pathname === "/profile" ? "border-border bg-muted" : "border-transparent hover:bg-muted"}`}>
          <UserAvatar name={userName} image={userImage} className="size-10" />
          <span className="hidden min-w-0 truncate text-sm font-bold lg:block">{userName}</span>
        </Link>
        <SignOutButton collapseLabel />
      </div>
    </aside>
  );
}

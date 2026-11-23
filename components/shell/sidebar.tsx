"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { shippedNavItems } from "@/lib/nav";
import { authClient } from "@/lib/auth/client";

export function Sidebar({ userName }: { userName: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const items = shippedNavItems();

  return (
    <aside className="sticky top-0 hidden h-dvh w-[72px] shrink-0 flex-col border-r-[3px] border-border bg-surface md:flex lg:w-[260px]">
      <div className="p-3 lg:p-4">
        <Link
          href="/"
          className="inline-block rounded-md border-[3px] border-border bg-primary px-2 py-1 shadow-md lg:px-4 lg:py-2"
        >
          <span className="font-display text-lg font-bold lg:text-2xl">
            <span className="lg:hidden">D</span>
            <span className="hidden lg:inline">Dompetin</span>
          </span>
        </Link>
      </div>
      <nav aria-label="Primary" className="flex-1 px-2 lg:px-3">
        <ul className="flex flex-col gap-1">
          {items.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  title={item.label}
                  className={`flex h-11 items-center justify-center gap-3 rounded-sm border-2 px-2 lg:justify-start lg:px-3 ${
                    active
                      ? "border-border bg-primary font-bold shadow-sm"
                      : "border-transparent hover:bg-muted"
                  }`}
                >
                  <Icon className="size-5 shrink-0" aria-hidden />
                  <span className="hidden text-sm lg:inline">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="border-t-2 border-border p-2 lg:p-3">
        <p className="hidden truncate px-1 text-sm font-bold lg:block">{userName}</p>
        <button
          type="button"
          onClick={async () => {
            await authClient.signOut();
            router.push("/login");
            router.refresh();
          }}
          className="mt-1 flex h-11 w-full items-center justify-center gap-2 rounded-sm border-2 border-transparent px-2 text-sm font-bold hover:bg-muted lg:justify-start lg:px-3"
        >
          <LogOut className="size-5" aria-hidden />
          <span className="hidden lg:inline">Log out</span>
        </button>
      </div>
    </aside>
  );
}
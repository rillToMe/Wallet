import {
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  PiggyBank,
  Target,
  LifeBuoy,
  Settings,
  type LucideIcon,
} from "lucide-react";
import type { MessageKey } from "./i18n";

export interface NavItem {
  label: MessageKey;
  href: string;
  icon: LucideIcon;
  shipped: boolean;
}

// DESIGN.md §17 - unshipped items are not rendered (no dead links).
// Flip `shipped` as each milestone lands.
export const NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/dashboard", icon: LayoutDashboard, shipped: true },
  { label: "Transactions", href: "/transactions", icon: ArrowLeftRight, shipped: true },
  { label: "Accounts", href: "/accounts", icon: Wallet, shipped: true },
  { label: "Budgets", href: "/budgets", icon: PiggyBank, shipped: true },
  { label: "Goals", href: "/goals", icon: Target, shipped: true },
  { label: "Survival", href: "/pkl", icon: LifeBuoy, shipped: true },
  { label: "Settings", href: "/settings", icon: Settings, shipped: true },
];

export const shippedNavItems = () => NAV_ITEMS.filter((item) => item.shipped);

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

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  shipped: boolean;
}

// DESIGN.md §17 — unshipped items are not rendered (no dead links).
// Flip `shipped` as each milestone lands.
export const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard, shipped: true },
  { label: "Transactions", href: "/transactions", icon: ArrowLeftRight, shipped: true },
  { label: "Accounts", href: "/accounts", icon: Wallet, shipped: true },
  { label: "Budgets", href: "/budgets", icon: PiggyBank, shipped: false },
  { label: "Goals", href: "/goals", icon: Target, shipped: false },
  { label: "PKL Mode", href: "/pkl", icon: LifeBuoy, shipped: false },
  { label: "Settings", href: "/settings", icon: Settings, shipped: false },
];

export const shippedNavItems = () => NAV_ITEMS.filter((item) => item.shipped);
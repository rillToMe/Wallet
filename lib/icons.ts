import {
  Utensils,
  Bus,
  Home,
  ShoppingBag,
  Wifi,
  HeartPulse,
  GraduationCap,
  Clapperboard,
  Sparkles,
  Receipt,
  Plane,
  Shapes,
  HandCoins,
  Banknote,
  Laptop,
  Store,
  Gift,
  Coins,
  Wallet,
  Landmark,
  Smartphone,
  PiggyBank,
  CircleDollarSign,
  type LucideIcon,
} from "lucide-react";
import { createElement } from "react";

const ICONS: Record<string, LucideIcon> = {
  utensils: Utensils,
  bus: Bus,
  home: Home,
  "shopping-bag": ShoppingBag,
  wifi: Wifi,
  "heart-pulse": HeartPulse,
  "graduation-cap": GraduationCap,
  clapperboard: Clapperboard,
  sparkles: Sparkles,
  receipt: Receipt,
  plane: Plane,
  shapes: Shapes,
  "hand-coins": HandCoins,
  banknote: Banknote,
  laptop: Laptop,
  store: Store,
  gift: Gift,
  coins: Coins,
  wallet: Wallet,
  landmark: Landmark,
  smartphone: Smartphone,
  "piggy-bank": PiggyBank,
  "circle-dollar-sign": CircleDollarSign,
};

export function getIcon(name: string): LucideIcon {
  return ICONS[name] ?? Shapes;
}

// Module-level component so dynamic icon lookup never creates components
// during render (react-hooks/static-components).
export function DynamicIcon({ name, className }: { name: string; className?: string }) {
  return createElement(ICONS[name] ?? Shapes, { className, "aria-hidden": true });
}

export const ICON_NAMES = Object.keys(ICONS);
export const ACCOUNT_ICONS = ["wallet", "landmark", "smartphone", "piggy-bank", "circle-dollar-sign"];
export const COLOR_TOKENS = ["yellow", "pink", "blue", "green", "red", "muted"] as const;

export const COLOR_CLASSES: Record<string, string> = {
  yellow: "bg-primary",
  pink: "bg-secondary",
  blue: "bg-accent",
  green: "bg-success",
  red: "bg-danger",
  muted: "bg-muted",
};

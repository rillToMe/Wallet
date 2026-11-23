import { prisma } from "../db/prisma";
import type { CategoryKind } from "@prisma/client";

// PRD §15.10 — default categories seeded per user on signup.
const DEFAULT_CATEGORIES: {
  name: string;
  kind: CategoryKind;
  icon: string;
  color: string;
}[] = [
  { name: "Food & Drinks", kind: "EXPENSE", icon: "utensils", color: "yellow" },
  { name: "Transportation", kind: "EXPENSE", icon: "bus", color: "blue" },
  { name: "Housing", kind: "EXPENSE", icon: "home", color: "pink" },
  { name: "Shopping", kind: "EXPENSE", icon: "shopping-bag", color: "pink" },
  { name: "Internet & Communication", kind: "EXPENSE", icon: "wifi", color: "blue" },
  { name: "Health", kind: "EXPENSE", icon: "heart-pulse", color: "green" },
  { name: "Education", kind: "EXPENSE", icon: "graduation-cap", color: "blue" },
  { name: "Entertainment", kind: "EXPENSE", icon: "clapperboard", color: "pink" },
  { name: "Personal Care", kind: "EXPENSE", icon: "sparkles", color: "green" },
  { name: "Bills", kind: "EXPENSE", icon: "receipt", color: "yellow" },
  { name: "Travel", kind: "EXPENSE", icon: "plane", color: "blue" },
  { name: "Other", kind: "EXPENSE", icon: "shapes", color: "muted" },
  { name: "Allowance", kind: "INCOME", icon: "hand-coins", color: "green" },
  { name: "Salary", kind: "INCOME", icon: "banknote", color: "green" },
  { name: "Freelance", kind: "INCOME", icon: "laptop", color: "blue" },
  { name: "Business", kind: "INCOME", icon: "store", color: "yellow" },
  { name: "Gift", kind: "INCOME", icon: "gift", color: "pink" },
  { name: "Other Income", kind: "INCOME", icon: "coins", color: "muted" },
];

export async function seedDefaultCategories(userId: string): Promise<void> {
  await prisma.category.createMany({
    data: DEFAULT_CATEGORIES.map((c) => ({ ...c, userId, isDefault: true })),
  });
}
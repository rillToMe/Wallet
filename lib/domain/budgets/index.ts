import { BUDGET_THRESHOLDS } from "./constants";
import { percentOf } from "../reporting";

export function budgetProgress(amount: bigint, spent: bigint | null) {
  if (amount <= 0n) throw new Error("Budget must be positive");
  if (spent === null) return { remaining: null, utilization: null, fill: 0, status: "unavailable" as const };
  const scaled = spent * 100n;
  const status = scaled >= amount * BUDGET_THRESHOLDS.over ? "over" : scaled >= amount * BUDGET_THRESHOLDS.high ? "high" : scaled >= amount * BUDGET_THRESHOLDS.warning ? "warning" : "on-track";
  const utilization = percentOf(spent, amount);
  return { remaining: amount - spent, utilization, fill: Math.min(100, Math.max(0, utilization)), status };
}

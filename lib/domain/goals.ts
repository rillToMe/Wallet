import { percentOf } from "./reporting";

export function goalProgress(target: bigint, entries: readonly { amountMinor: bigint }[]) {
  if (target <= 0n) throw new Error("Target must be positive");
  const current = entries.reduce((sum, entry) => sum + entry.amountMinor, 0n);
  if (current < 0n) throw new Error("Goal cannot have a negative allocation");
  return { current, progress: percentOf(current, target), fill: Math.min(100, percentOf(current, target)), canComplete: current >= target };
}

export function goalEntryAmount(current: bigint, amount: bigint, type: "CONTRIBUTION" | "WITHDRAWAL") {
  if (amount <= 0n) throw new Error("Amount must be greater than zero");
  if (type === "WITHDRAWAL" && amount > current) throw new Error("Withdrawal exceeds the reserved amount");
  return type === "WITHDRAWAL" ? -amount : amount;
}

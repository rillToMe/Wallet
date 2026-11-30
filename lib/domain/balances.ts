/**
 * Account balance derivation - PRD §15.2.
 * Balances are never stored; they are computed from the ledger.
 * Amounts are unsigned except refunds (negative EXPENSE rows).
 */

export type LedgerTransactionType = "INCOME" | "EXPENSE" | "TRANSFER";

export interface LedgerEntry {
  type: LedgerTransactionType;
  amountMinor: bigint;
  accountId: string;
  toAccountId: string | null;
  toAmountMinor: bigint | null;
}

export function accountBalance(
  initialBalanceMinor: bigint,
  entries: readonly LedgerEntry[],
  accountId: string,
): bigint {
  let balance = initialBalanceMinor;
  for (const entry of entries) {
    if (entry.type === "TRANSFER") {
      if (entry.accountId === accountId) balance -= entry.amountMinor;
      if (entry.toAccountId === accountId) {
        balance += entry.toAmountMinor ?? entry.amountMinor;
      }
    } else if (entry.accountId === accountId) {
      balance += entry.type === "INCOME" ? entry.amountMinor : -entry.amountMinor;
    }
  }
  return balance;
}

export function accountBalances(
  accounts: readonly { id: string; initialBalanceMinor: bigint }[],
  entries: readonly LedgerEntry[],
): Map<string, bigint> {
  const balances = new Map<string, bigint>(
    accounts.map((a) => [a.id, a.initialBalanceMinor]),
  );
  for (const entry of entries) {
    if (entry.type === "TRANSFER") {
      const source = balances.get(entry.accountId);
      if (source !== undefined) {
        balances.set(entry.accountId, source - entry.amountMinor);
      }
      if (entry.toAccountId !== null) {
        const dest = balances.get(entry.toAccountId);
        if (dest !== undefined) {
          balances.set(
            entry.toAccountId,
            dest + (entry.toAmountMinor ?? entry.amountMinor),
          );
        }
      }
    } else {
      const current = balances.get(entry.accountId);
      if (current !== undefined) {
        balances.set(
          entry.accountId,
          current + (entry.type === "INCOME" ? entry.amountMinor : -entry.amountMinor),
        );
      }
    }
  }
  return balances;
}

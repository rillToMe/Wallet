import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Point Prisma at the isolated test database BEFORE importing any db module.
const testUrl = process.env.TEST_DATABASE_URL;
if (testUrl) process.env.DATABASE_URL = testUrl;

const { prisma } = await import("../db/prisma");
const accounts = await import("./accounts");
const transactions = await import("./transactions");
const categories = await import("./categories");
const { accountBalances } = await import("../domain/balances");
const { periodTotals } = await import("../domain/period");
const { ServiceError } = await import("./errors");

const describeDb = describe.skipIf(!testUrl);

describeDb("services integration (test database)", () => {
  let userA: string;
  let userB: string;
  let accountA: string;
  let accountB: string;
  let expenseCategory: string;
  let incomeCategory: string;

  const date = new Date(Date.UTC(2026, 10, 15));

  beforeAll(async () => {
    if (!testUrl) return;
    const a = await prisma.user.create({
      data: { email: `a-${Date.now()}@test.dev`, name: "A" },
    });
    const b = await prisma.user.create({
      data: { email: `b-${Date.now()}@test.dev`, name: "B" },
    });
    userA = a.id;
    userB = b.id;
    const acc1 = await accounts.createAccount(userA, {
      name: "Cash",
      type: "CASH",
      currency: "IDR",
      initialBalance: "100000",
      color: "yellow",
      icon: "wallet",
    });
    const acc2 = await accounts.createAccount(userA, {
      name: "Bank",
      type: "BANK",
      currency: "IDR",
      initialBalance: "0",
      color: "blue",
      icon: "landmark",
    });
    accountA = acc1.id;
    accountB = acc2.id;
    const food = await prisma.category.create({
      data: { userId: userA, name: "Food", kind: "EXPENSE", icon: "utensils", color: "yellow" },
    });
    const salary = await prisma.category.create({
      data: { userId: userA, name: "Salary", kind: "INCOME", icon: "banknote", color: "green" },
    });
    expenseCategory = food.id;
    incomeCategory = salary.id;
  });

  afterAll(async () => {
    if (!testUrl) return;
    await prisma.user.deleteMany({ where: { id: { in: [userA, userB] } } });
    await prisma.$disconnect();
  });

  it("rejects cross-user access to transactions (AC-13)", async () => {
    const created = await transactions.createTransaction(userA, {
      type: "EXPENSE",
      amount: "20000",
      accountId: accountA,
      categoryId: expenseCategory,
      transactionDate: date,
      isRefund: false,
    });
    await expect(transactions.getTransaction(userB, created.id)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(
      transactions.updateTransaction(userB, created.id, {
        type: "EXPENSE",
        amount: "1",
        accountId: accountA,
        transactionDate: date,
        isRefund: false,
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(transactions.deleteTransaction(userB, created.id)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await transactions.deleteTransaction(userA, created.id);
  });

  it("keeps transfer net worth and period totals unchanged (AC-03)", async () => {
    await transactions.createTransaction(userA, {
      type: "TRANSFER",
      amount: "100000",
      accountId: accountA,
      toAccountId: accountB,
      transactionDate: date,
    });
    const entries = await prisma.transaction.findMany({ where: { userId: userA } });
    const balances = accountBalances(
      [
        { id: accountA, initialBalanceMinor: 100000n },
        { id: accountB, initialBalanceMinor: 0n },
      ],
      entries,
    );
    expect(balances.get(accountA)).toBe(0n);
    expect(balances.get(accountB)).toBe(100000n);
    const totals = periodTotals(entries, new Date(Date.UTC(2026, 10, 1)), new Date(Date.UTC(2026, 10, 30)));
    expect(totals.income).toBe(0n);
    expect(totals.expenses).toBe(0n);
  });

  it("rejects same-account and cross-currency transfers", async () => {
    await expect(
      transactions.createTransaction(userA, {
        type: "TRANSFER",
        amount: "1000",
        accountId: accountA,
        toAccountId: accountA,
        transactionDate: date,
      }),
    ).rejects.toMatchObject({ code: "VALIDATION" });

    const usd = await accounts.createAccount(userA, {
      name: "USD wallet",
      type: "EWALLET",
      currency: "USD",
      initialBalance: "0",
      color: "green",
      icon: "smartphone",
    });
    await expect(
      transactions.createTransaction(userA, {
        type: "TRANSFER",
        amount: "1000",
        accountId: accountA,
        toAccountId: usd.id,
        transactionDate: date,
      }),
    ).rejects.toMatchObject({ code: "VALIDATION" });
    await prisma.account.delete({ where: { id: usd.id } });
  });

  it("rejects category kind mismatch", async () => {
    await expect(
      transactions.createTransaction(userA, {
        type: "EXPENSE",
        amount: "1000",
        accountId: accountA,
        categoryId: incomeCategory,
        transactionDate: date,
        isRefund: false,
      }),
    ).rejects.toMatchObject({ code: "VALIDATION" });
  });

  it("adds income only to the selected wallet without changing opening balances", async () => {
    const wallets = await prisma.account.findMany({ where: { userId: userA } });
    const before = await prisma.transaction.findMany({ where: { userId: userA } });
    const balancesBefore = accountBalances(wallets, before);
    const income = await transactions.createTransaction(userA, {
      type: "INCOME",
      amount: "25000",
      accountId: accountB,
      transactionDate: date,
    });

    try {
      const after = await prisma.transaction.findMany({ where: { userId: userA } });
      const balancesAfter = accountBalances(wallets, after);
      expect(income).toMatchObject({ type: "INCOME", currency: "IDR", amountMinor: 25000n, accountId: accountB, categoryId: null });
      expect(balancesAfter.get(accountB)).toBe((balancesBefore.get(accountB) ?? 0n) + 25000n);
      expect(balancesAfter.get(accountA)).toBe(balancesBefore.get(accountA));
      const updatedWallets = await prisma.account.findMany({ where: { userId: userA } });
      expect(updatedWallets.map((wallet) => [wallet.id, wallet.initialBalanceMinor]).sort()).toEqual(wallets.map((wallet) => [wallet.id, wallet.initialBalanceMinor]).sort());
      const start = new Date(Date.UTC(2026, 10, 1));
      const end = new Date(Date.UTC(2026, 10, 30));
      expect(periodTotals(after, start, end).income - periodTotals(before, start, end).income).toBe(25000n);
      expect(periodTotals(after, start, end).expenses).toBe(periodTotals(before, start, end).expenses);
    } finally {
      await transactions.deleteTransaction(userA, income.id);
    }
  });

  it("adds USD income with exact cents and rejects invalid or inaccessible deposits", async () => {
    const wallet = await accounts.createAccount(userA, {
      name: "Income in USD",
      type: "BANK",
      currency: "USD",
      initialBalance: "3.25",
      color: "green",
      icon: "landmark",
    });
    const input = { type: "INCOME" as const, amount: "10.75", accountId: wallet.id, transactionDate: date };

    try {
      await expect(transactions.createTransaction(userB, input)).rejects.toMatchObject({ code: "NOT_FOUND" });
      await expect(transactions.createTransaction(userA, { ...input, amount: "0" })).rejects.toMatchObject({ code: "VALIDATION" });
      await expect(transactions.createTransaction(userA, { ...input, amount: "-10" })).rejects.toThrow();
      await expect(transactions.createTransaction(userA, { ...input, amount: "10.755" })).rejects.toThrow();
      const income = await transactions.createTransaction(userA, input);
      expect(income.amountMinor).toBe(1075n);
      const entries = await prisma.transaction.findMany({ where: { accountId: wallet.id } });
      expect(accountBalances([wallet], entries).get(wallet.id)).toBe(1400n);
      expect(entries).toHaveLength(1);
      await accounts.setAccountArchived(userA, wallet.id, true);
      await expect(transactions.createTransaction(userA, input)).rejects.toMatchObject({ code: "VALIDATION" });
      expect(await prisma.transaction.count({ where: { accountId: wallet.id } })).toBe(1);
    } finally {
      await prisma.transaction.deleteMany({ where: { userId: userA, accountId: wallet.id } });
      await accounts.deleteAccount(userA, wallet.id);
    }
  });

  it("reassigns categories atomically and rejects foreign ownership (AC-18)", async () => {
    const source = await categories.saveCategory(userA, { name: "Temporary", kind: "EXPENSE", icon: "shapes", color: "yellow" });
    const entry = await transactions.createTransaction(userA, { type: "EXPENSE", accountId: accountA, amount: "100", categoryId: source.id, transactionDate: date, isRefund: false });
    await expect(categories.deleteCategory(userB, source.id, expenseCategory)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(categories.deleteCategory(userA, source.id)).rejects.toMatchObject({ code: "CONFLICT" });
    await categories.deleteCategory(userA, source.id, expenseCategory);
    expect((await transactions.getTransaction(userA, entry.id)).categoryId).toBe(expenseCategory);
    await transactions.deleteTransaction(userA, entry.id);
  });

  it("supports unlinked refunds and editing a linked refund without counting itself", async () => {
    const original = await transactions.createTransaction(userA, { type: "EXPENSE", accountId: accountA, amount: "100", transactionDate: date, isRefund: false });
    const refund = await transactions.createTransaction(userA, { type: "EXPENSE", accountId: accountA, amount: "100", refundOfId: original.id, transactionDate: date, isRefund: true });
    await expect(transactions.updateTransaction(userA, refund.id, { type: "EXPENSE", accountId: accountA, amount: "100", refundOfId: original.id, transactionDate: date, isRefund: true })).resolves.toMatchObject({ amountMinor: -100n });
    await expect(transactions.updateTransaction(userA, original.id, { type: "EXPENSE", accountId: accountA, amount: "50", transactionDate: date, isRefund: false })).rejects.toMatchObject({ code: "VALIDATION" });
    await transactions.deleteTransaction(userA, refund.id);
    await transactions.deleteTransaction(userA, original.id);
    const standalone = await transactions.createTransaction(userA, { type: "EXPENSE", accountId: accountA, amount: "100", transactionDate: date, isRefund: true });
    expect(standalone.amountMinor).toBe(-100n);
    await transactions.deleteTransaction(userA, standalone.id);
  });

  it("enforces refund limits and nets refunds against expenses", async () => {
    const original = await transactions.createTransaction(userA, {
      type: "EXPENSE",
      amount: "50000",
      accountId: accountA,
      categoryId: expenseCategory,
      transactionDate: date,
      isRefund: false,
    });
    await expect(
      transactions.createTransaction(userA, {
        type: "EXPENSE",
        amount: "60000",
        accountId: accountA,
        isRefund: true,
        refundOfId: original.id,
        transactionDate: date,
      }),
    ).rejects.toMatchObject({ code: "VALIDATION" });

    await transactions.createTransaction(userA, {
      type: "EXPENSE",
      amount: "20000",
      accountId: accountA,
      isRefund: true,
      refundOfId: original.id,
      transactionDate: date,
    });
    const entries = await prisma.transaction.findMany({
      where: { userId: userA, type: "EXPENSE" },
    });
    const totals = periodTotals(entries, new Date(Date.UTC(2026, 10, 1)), new Date(Date.UTC(2026, 10, 30)));
    expect(totals.expenses).toBe(30000n);
  });

  it("blocks deleting accounts that have transactions (FR-ACC-006)", async () => {
    await expect(accounts.deleteAccount(userA, accountA)).rejects.toMatchObject({
      code: "CONFLICT",
    });
    expect(new ServiceError("CONFLICT", "x").code).toBe("CONFLICT");
  });

  it("reflects edits and deletes in derived balances (AC-02)", async () => {
    const created = await transactions.createTransaction(userA, {
      type: "INCOME",
      amount: "50000",
      accountId: accountB,
      categoryId: incomeCategory,
      transactionDate: date,
    });
    const before = await prisma.transaction.findMany({ where: { userId: userA } });
    const balanceBefore = accountBalances(
      [{ id: accountB, initialBalanceMinor: 0n }],
      before,
    ).get(accountB);
    await transactions.updateTransaction(userA, created.id, {
      type: "INCOME",
      amount: "70000",
      accountId: accountB,
      categoryId: incomeCategory,
      transactionDate: date,
    });
    const after = await prisma.transaction.findMany({ where: { userId: userA } });
    const balanceAfter = accountBalances(
      [{ id: accountB, initialBalanceMinor: 0n }],
      after,
    ).get(accountB);
    expect(balanceAfter! - balanceBefore!).toBe(20000n);
    await transactions.deleteTransaction(userA, created.id);
    const final = await prisma.transaction.findMany({ where: { userId: userA } });
    expect(
      accountBalances([{ id: accountB, initialBalanceMinor: 0n }], final).get(accountB),
    ).toBe(balanceBefore! - 50000n);
  });
});

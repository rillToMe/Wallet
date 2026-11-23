import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Point Prisma at the isolated test database BEFORE importing any db module.
const testUrl = process.env.TEST_DATABASE_URL;
if (testUrl) process.env.DATABASE_URL = testUrl;

const { prisma } = await import("../db/prisma");
const accounts = await import("./accounts");
const transactions = await import("./transactions");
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
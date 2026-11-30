import { beforeEach, afterEach, describe, expect, it } from "vitest";

const testUrl = process.env.TEST_DATABASE_URL;
if (testUrl) process.env.DATABASE_URL = testUrl;
const { prisma } = await import("../db/prisma");
const { createAccount, setAccountArchived, setDefaultAccount } = await import("./accounts");
const { createTransaction } = await import("./transactions");
const { saveBudget, getBudgetPage, deleteBudget } = await import("./budgets");
const { saveGoal, addGoalEntry, getGoals, setGoalStatus } = await import("./goals");
const { getDashboardData } = await import("./dashboard");
const { getPklData } = await import("./pkl");
const { todayInTimezone, addDays } = await import("../domain/dates");
const { budgetSchema, goalSchema, goalEntrySchema } = await import("../validation/schemas");

describe.skipIf(!testUrl)("control services", () => {
  let userId: string;
  let foreignId: string;
  let accountId: string;
  beforeEach(async () => {
    userId = (await prisma.user.create({ data: { email: `control-${crypto.randomUUID()}@test.dev`, name: "Control" } })).id;
    foreignId = (await prisma.user.create({ data: { email: `foreign-${crypto.randomUUID()}@test.dev`, name: "Foreign" } })).id;
    accountId = (await createAccount(userId, { name: "Cash", type: "CASH", currency: "IDR", initialBalance: "1000000", icon: "wallet", color: "yellow" })).id;
  });
  afterEach(async () => { await prisma.user.deleteMany({ where: { id: { in: [userId, foreignId] } } }); });

  it("derives budgets from actual expenses and blocks duplicate overall budgets", async () => {
    const budget = await saveBudget(userId, budgetSchema.parse({ month: "2026-11", amount: "100000" }));
    await expect(saveBudget(userId, budgetSchema.parse({ month: "2026-11", amount: "200000" }))).rejects.toMatchObject({ code: "P2002" });
    await createTransaction(userId, { accountId, type: "EXPENSE", amount: "80000", transactionDate: new Date("2026-11-15"), isRefund: false });
    expect((await getBudgetPage(userId, "2026-11")).budgets[0]).toMatchObject({ spent: "80000", remaining: "20000", status: "warning" });
    await expect(deleteBudget(foreignId, budget.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("keeps goal allocations out of the ledger and rejects overdraw and foreign access", async () => {
    const goal = await saveGoal(userId, goalSchema.parse({ name: "Laptop", target: "100000", priority: 1 }));
    await addGoalEntry(userId, goal.id, goalEntrySchema.parse({ type: "CONTRIBUTION", amount: "100000", entryDate: "2026-11-15" }));
    expect(await prisma.transaction.count({ where: { userId } })).toBe(0);
    await expect(addGoalEntry(userId, goal.id, goalEntrySchema.parse({ type: "WITHDRAWAL", amount: "100001", entryDate: "2026-11-15" }))).rejects.toMatchObject({ code: "VALIDATION" });
    await expect(addGoalEntry(foreignId, goal.id, goalEntrySchema.parse({ type: "WITHDRAWAL", amount: "1", entryDate: "2026-11-15" }))).rejects.toMatchObject({ code: "NOT_FOUND" });
    await setGoalStatus(userId, goal.id, "COMPLETED");
    expect((await getGoals(userId))[0]).toMatchObject({ current: "100000", status: "COMPLETED" });
  });

  it("shows N/A for missing FX and excludes archived account spending", async () => {
    const usd = await createAccount(userId, { name: "USD", type: "BANK", currency: "USD", initialBalance: "10", color: "blue", icon: "wallet" });
    await createTransaction(userId, { accountId: usd.id, type: "EXPENSE", amount: "1", transactionDate: new Date("2026-11-15"), isRefund: false });
    expect((await getDashboardData(userId, "custom", { from: "2026-11-01", to: "2026-11-30" })).expenses).toBeNull();
    await setDefaultAccount(userId, accountId);
    await setAccountArchived(userId, usd.id, true);
    expect((await getDashboardData(userId, "custom", { from: "2026-11-01", to: "2026-11-30" })).expenses).toBe("0");
  });

  it("reserves active goals in PKL and releases archived allocations", async () => {
    const today = todayInTimezone("Asia/Jakarta");
    await prisma.user.update({ where: { id: userId }, data: { nextIncomeDate: addDays(today, 11), emergencyFundMinor: 100000n, dailyBaselineMinor: 50000n } });
    const goal = await saveGoal(userId, goalSchema.parse({ name: "Emergency", target: "500000", priority: 1 }));
    await addGoalEntry(userId, goal.id, goalEntrySchema.parse({ type: "CONTRIBUTION", amount: "200000", entryDate: today.toISOString().slice(0, 10) }));
    await createTransaction(userId, { type: "EXPENSE", amount: "20000", accountId, transactionDate: today, isRefund: false });
    expect(await getPklData(userId)).toMatchObject({ available: "680000", dailyLimit: "61818", safeToSpendToday: "41818", runway: "13" });
    await prisma.user.update({ where: { id: userId }, data: { survivalMode: "IRREGULAR_INCOME" } });
    expect(await getPklData(userId)).toMatchObject({ survivalMode: "IRREGULAR_INCOME", available: "680000", dailyLimit: "61818", safeToSpendToday: "41818", runway: "13" });
    await setGoalStatus(userId, goal.id, "ARCHIVED");
    expect((await getPklData(userId)).available).toBe("880000");
  });
});

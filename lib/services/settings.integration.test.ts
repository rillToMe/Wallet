import { beforeEach, afterEach, describe, expect, it } from "vitest";

const testUrl = process.env.TEST_DATABASE_URL;
if (testUrl) process.env.DATABASE_URL = testUrl;
const { prisma } = await import("../db/prisma");
const { createAccount } = await import("./accounts");
const { createTransaction } = await import("./transactions");
const { savePreferences, savePklSettings, deleteUserData } = await import("./settings");
const { preferencesSchema, pklSettingsSchema } = await import("../validation/schemas");

describe.skipIf(!testUrl)("settings services", () => {
  let userId: string;
  let foreignId: string;
  let accountId: string;
  beforeEach(async () => {
    userId = (await prisma.user.create({ data: { email: `settings-${crypto.randomUUID()}@test.dev`, name: "Settings", onboardingCompleted: true, emergencyFundMinor: 10000n } })).id;
    foreignId = (await prisma.user.create({ data: { email: `settings-foreign-${crypto.randomUUID()}@test.dev`, name: "Foreign" } })).id;
    accountId = (await createAccount(userId, { name: "Cash", type: "CASH", currency: "IDR", initialBalance: "1000000", icon: "wallet", color: "yellow" })).id;
    await createTransaction(userId, { type: "EXPENSE", accountId, amount: "20000", transactionDate: new Date("2026-11-15"), isRefund: false });
  });
  afterEach(async () => { await prisma.user.deleteMany({ where: { id: { in: [userId, foreignId] } } }); });

  it("rejects invalid account deletion confirmation", async () => {
    await expect(deleteUserData(userId, "delete")).rejects.toMatchObject({ code: "VALIDATION" });
  });

  it("preserves stored PKL denominations when reporting currency changes", async () => {
    await savePreferences(userId, preferencesSchema.parse({ baseCurrency: "USD", locale: "en-US", timezone: "Asia/Jakarta", weekStart: "MONDAY", dateFormat: "yyyy-MM-dd", theme: "DARK", defaultAccountId: accountId }));
    expect(await prisma.user.findUniqueOrThrow({ where: { id: userId } })).toMatchObject({ baseCurrency: "USD", pklCurrency: "IDR", emergencyFundMinor: 10000n });
    const foreign = await createAccount(foreignId, { name: "Foreign", type: "CASH", currency: "IDR", initialBalance: "0", color: "yellow", icon: "wallet" });
    await expect(savePreferences(userId, preferencesSchema.parse({ baseCurrency: "IDR", locale: "id-ID", timezone: "Asia/Jakarta", weekStart: "MONDAY", dateFormat: "dd/MM/yyyy", theme: "LIGHT", defaultAccountId: foreign.id }))).rejects.toMatchObject({ code: "VALIDATION" });
  });

  it("persists the selected survival mode with its settings", async () => {
    await savePklSettings(userId, pklSettingsSchema.parse({ survivalMode: "IRREGULAR_INCOME", nextIncomeDate: "", expectedIncome: "", emergencyFund: "10000", dailyBaseline: "" }));
    expect(await prisma.user.findUniqueOrThrow({ where: { id: userId } })).toMatchObject({ survivalMode: "IRREGULAR_INCOME", emergencyFundMinor: 10000n });
  });
});

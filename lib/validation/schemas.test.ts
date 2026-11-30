import { describe, expect, it } from "vitest";
import { calendarDateSchema, pklSettingsSchema, SURVIVAL_MODES } from "./schemas";

describe("strict calendar dates", () => {
  it.each(["2026-02-29", "2026-02-30", "2026-13-01", "not-a-date"])("rejects %s", (date) => expect(calendarDateSchema.safeParse(date).success).toBe(false));
  it("accepts leap days", () => expect(calendarDateSchema.parse("2028-02-29").toISOString()).toBe("2028-02-29T00:00:00.000Z"));
});

describe("survival mode settings", () => {
  it.each(SURVIVAL_MODES)("accepts %s", (survivalMode) => {
    expect(pklSettingsSchema.safeParse({ survivalMode, nextIncomeDate: "", expectedIncome: "", emergencyFund: "0", dailyBaseline: "" }).success).toBe(true);
  });
  it("rejects unsupported modes", () => {
    expect(pklSettingsSchema.safeParse({ survivalMode: "UNKNOWN", nextIncomeDate: "", expectedIncome: "", emergencyFund: "0", dailyBaseline: "" }).success).toBe(false);
  });
});

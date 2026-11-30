import { describe, expect, it } from "vitest";
import { aggregateToBase } from "@/lib/domain/currency";
import { LANDING_DEMO } from "./demo";

describe("public landing demonstration", () => {
  it("keeps wallet totals and reserved savings consistent with the PKL example", () => {
    const { total } = aggregateToBase(
      LANDING_DEMO.wallets.map((wallet) => ({ currency: LANDING_DEMO.currency, minor: wallet.minor })),
      LANDING_DEMO.currency,
      [],
    );
    expect(total).toBe(LANDING_DEMO.input.totalBalance);
    expect(LANDING_DEMO.goal.current).toBe(LANDING_DEMO.input.reservedFunds);
  });

  it("shows the domain-calculated daily limit, safe amount and progress", () => {
    expect(LANDING_DEMO.pkl).toMatchObject({
      available: 700000n,
      daysRemaining: 14,
      dailyLimit: 50000n,
      safeToSpendToday: 30000n,
      status: "on-track",
    });
    expect(LANDING_DEMO.budget).toMatchObject({ remaining: 150000n, fill: 70, status: "on-track" });
    expect(LANDING_DEMO.goal.fill).toBe(40);
  });
});

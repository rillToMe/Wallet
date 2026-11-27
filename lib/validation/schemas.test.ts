import { describe, expect, it } from "vitest";
import { calendarDateSchema } from "./schemas";

describe("strict calendar dates", () => {
  it.each(["2026-02-29", "2026-02-30", "2026-13-01", "not-a-date"])("rejects %s", (date) => expect(calendarDateSchema.safeParse(date).success).toBe(false));
  it("accepts leap days", () => expect(calendarDateSchema.parse("2028-02-29").toISOString()).toBe("2028-02-29T00:00:00.000Z"));
});

import { describe, expect, it } from "vitest";
import {
  addDays,
  daysBetween,
  endOfMonth,
  startOfMonth,
  startOfWeek,
  todayInTimezone,
} from "./dates";

describe("todayInTimezone (PRD §15.15)", () => {
  it("uses the calendar day in the user's timezone", () => {
    // 2026-11-23 20:00 UTC = 2026-11-24 03:00 in Jakarta (UTC+7)
    const now = new Date(Date.UTC(2026, 10, 23, 20, 0));
    expect(todayInTimezone("Asia/Jakarta", now)).toEqual(new Date(Date.UTC(2026, 10, 24)));
    expect(todayInTimezone("UTC", now)).toEqual(new Date(Date.UTC(2026, 10, 23)));
    // New York (UTC-5) still Nov 23
    expect(todayInTimezone("America/New_York", now)).toEqual(new Date(Date.UTC(2026, 10, 23)));
  });
});

describe("month and week boundaries", () => {
  it("computes inclusive month ranges", () => {
    const mid = new Date(Date.UTC(2026, 10, 15));
    expect(startOfMonth(mid)).toEqual(new Date(Date.UTC(2026, 10, 1)));
    expect(endOfMonth(mid)).toEqual(new Date(Date.UTC(2026, 10, 30)));
    expect(endOfMonth(new Date(Date.UTC(2024, 1, 10)))).toEqual(new Date(Date.UTC(2024, 1, 29)));
  });

  it("respects week start setting", () => {
    const wed = new Date(Date.UTC(2026, 10, 25)); // Wednesday
    expect(startOfWeek(wed, 1)).toEqual(new Date(Date.UTC(2026, 10, 23))); // Monday
    expect(startOfWeek(wed, 0)).toEqual(new Date(Date.UTC(2026, 10, 22))); // Sunday
  });

  it("counts calendar days", () => {
    expect(daysBetween(new Date(Date.UTC(2026, 10, 23)), new Date(Date.UTC(2026, 11, 4)))).toBe(11);
    expect(addDays(new Date(Date.UTC(2026, 10, 23)), 11)).toEqual(new Date(Date.UTC(2026, 11, 4)));
  });
});
/**
 * Calendar-date helpers - PRD §15.15.
 * transactionDate values are calendar days stored as UTC midnight.
 * "Today" is the calendar day in the user's IANA timezone.
 */

import { TZDate } from "@date-fns/tz";

const DAY_MS = 86_400_000;

export function todayInTimezone(timeZone: string, now: Date = new Date()): Date {
  const local = new TZDate(now, timeZone);
  return new Date(
    Date.UTC(local.getFullYear(), local.getMonth(), local.getDate()),
  );
}

export function startOfMonth(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

export function endOfMonth(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0));
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

export function daysBetween(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / DAY_MS);
}

export function startOfWeek(date: Date, weekStartsOn: 0 | 1): Date {
  const day = date.getUTCDay();
  const diff = (day - weekStartsOn + 7) % 7;
  return addDays(date, -diff);
}

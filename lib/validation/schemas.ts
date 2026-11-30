import { z } from "zod";
import { MAX_PROFILE_PHOTO_BYTES, PROFILE_PHOTO_TYPES } from "../profile-photo";

export const currencySchema = z.enum(["IDR", "USD"]);
export const languageSchema = z.enum(["id", "en"]);
export const SURVIVAL_MODES = ["MONTHLY_ALLOWANCE", "INTERNSHIP", "MONTHLY_SALARY", "IRREGULAR_INCOME"] as const;
export const survivalModeSchema = z.enum(SURVIVAL_MODES);

// Plain decimal string; '.' decimal separator only. Precision and range are
// enforced by parseMinorUnits per currency (PRD §15.1, §18).
export const moneyInputSchema = z
  .string()
  .trim()
  .min(1)
  .max(24)
  .regex(/^\d+(\.\d+)?$/, "Enter a valid amount");

export const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
  .refine((s) => { const date = new Date(`${s}T00:00:00.000Z`); return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === s; }, "Invalid calendar date")
  .transform((s) => new Date(`${s}T00:00:00.000Z`))
  .refine((d) => !Number.isNaN(d.getTime()), "Invalid date");

export const accountTypeSchema = z.enum(["CASH", "BANK", "EWALLET", "SAVINGS", "OTHER"]);
export const categoryKindSchema = z.enum(["INCOME", "EXPENSE"]);
export const transactionTypeSchema = z.enum(["INCOME", "EXPENSE", "TRANSFER"]);

export const createAccountSchema = z.object({
  name: z.string().trim().min(1).max(80),
  type: accountTypeSchema,
  currency: currencySchema,
  initialBalance: moneyInputSchema,
  color: z.enum(["yellow", "pink", "blue", "green", "red", "muted"]).default("yellow"),
  icon: z.string().trim().min(1).max(40).default("wallet"),
});

export const updateAccountSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(80),
  type: accountTypeSchema,
  color: z.enum(["yellow", "pink", "blue", "green", "red", "muted"]),
  icon: z.string().trim().min(1).max(40),
});

const transactionBase = {
  amount: moneyInputSchema,
  accountId: z.string().min(1),
  transactionDate: calendarDateSchema,
  description: z.string().trim().max(200).optional(),
  merchant: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(2000).optional(),
};

export const createTransactionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("INCOME"),
    ...transactionBase,
    categoryId: z.string().min(1).nullable().optional(),
  }),
  z.object({
    type: z.literal("EXPENSE"),
    ...transactionBase,
    categoryId: z.string().min(1).nullable().optional(),
    isRefund: z.boolean().default(false),
    refundOfId: z.string().min(1).nullable().optional(),
  }),
  z.object({
    type: z.literal("TRANSFER"),
    ...transactionBase,
    toAccountId: z.string().min(1),
  }),
]);

export const updateTransactionSchema = z.object({
  id: z.string().min(1),
  data: createTransactionSchema,
});

export const transactionFiltersSchema = z.object({
  type: transactionTypeSchema.optional(),
  accountId: z.string().min(1).optional(),
  categoryId: z.string().min(1).optional(),
  from: calendarDateSchema.optional(),
  to: calendarDateSchema.optional(),
  q: z.string().trim().max(200).optional(),
  cursor: z.string().min(1).optional(),
  sort: z.enum(["date-desc", "date-asc", "amount-desc", "amount-asc"]).default("date-desc"),
});

export const budgetSchema = z.object({
  month: z.string().regex(/^(20\d{2}|21\d{2})-(0[1-9]|1[0-2])$/),
  categoryId: z.preprocess((v) => v === "" ? null : v, z.string().min(1).nullable().default(null)),
  amount: moneyInputSchema,
});

export const goalSchema = z.object({
  name: z.string().trim().min(1).max(80),
  target: moneyInputSchema,
  deadline: z.preprocess((v) => v === "" ? null : v, calendarDateSchema.nullable().default(null)),
  priority: z.coerce.number().int().min(1).max(3),
  description: z.string().trim().max(2000).default(""),
});

export const goalEntrySchema = z.object({
  type: z.enum(["CONTRIBUTION", "WITHDRAWAL"]),
  amount: moneyInputSchema,
  entryDate: calendarDateSchema,
  note: z.string().trim().max(2000).default(""),
});

export const createCategorySchema = z.object({
  name: z.string().trim().min(1).max(80),
  kind: categoryKindSchema,
  icon: z.string().trim().min(1).max(40),
  color: z.enum(["yellow", "pink", "blue", "green", "red", "muted"]),
});

export const fxRateSchema = z.object({
  fromCurrency: currencySchema,
  toCurrency: currencySchema,
  rate: z.string().trim().min(1).max(21).regex(/^\d{1,10}(\.\d{1,10})?$/, "Use a positive rate with at most ten decimal places"),
  asOfDate: calendarDateSchema,
});

export const timezoneSchema = z.string().min(1).max(64).refine((value) => { try { new Intl.DateTimeFormat("en", { timeZone: value }); return true; } catch { return false; } }, "Invalid timezone");

export const profileSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.email().max(254).transform((value) => value.toLowerCase()),
});

export const profilePhotoSchema = z.file().min(1, "Choose a photo first.").max(MAX_PROFILE_PHOTO_BYTES, "Photo must be 2 MB or smaller.").mime(PROFILE_PHOTO_TYPES, "Choose a JPG, PNG or WebP photo.");

export const preferencesSchema = z.object({
  baseCurrency: currencySchema,
  locale: z.enum(["id-ID", "en-US"]),
  timezone: timezoneSchema,
  weekStart: z.enum(["MONDAY", "SUNDAY"]),
  dateFormat: z.enum(["dd/MM/yyyy", "MM/dd/yyyy", "yyyy-MM-dd"]),
  theme: z.enum(["LIGHT", "DARK"]),
  defaultAccountId: z.preprocess((value) => value === "" ? null : value, z.string().min(1).nullable()),
});

export const pklSettingsSchema = z.object({
  survivalMode: survivalModeSchema,
  nextIncomeDate: z.preprocess((value) => value === "" ? null : value, calendarDateSchema.nullable()),
  expectedIncome: z.preprocess((value) => value === "" ? null : value, moneyInputSchema.nullable()),
  emergencyFund: moneyInputSchema,
  dailyBaseline: z.preprocess((value) => value === "" ? null : value, moneyInputSchema.nullable()),
});

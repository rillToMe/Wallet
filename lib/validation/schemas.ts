import { z } from "zod";

export const currencySchema = z.enum(["IDR", "USD"]);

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
  rate: z.string().trim().min(1).max(32),
  asOfDate: calendarDateSchema,
});
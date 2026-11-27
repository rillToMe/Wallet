import { prisma } from "../db/prisma";
import { parseRateScaled, type StoredRate } from "../domain/currency";
import { ServiceError } from "./errors";
import type { z } from "zod";
import type { fxRateSchema } from "../validation/schemas";

export async function listRates(userId: string): Promise<StoredRate[]> {
  const rows = await prisma.fxRate.findMany({ where: { userId } });
  return rows.map((r) => ({
    fromCurrency: r.fromCurrency,
    toCurrency: r.toCurrency,
    rateScaled: BigInt(r.rate.toFixed(10).replace(".", "")),
    asOfDate: r.asOfDate,
  }));
}

export async function upsertRate(userId: string, input: z.infer<typeof fxRateSchema>) {
  if (input.fromCurrency === input.toCurrency) {
    throw new ServiceError("VALIDATION", "Currencies must differ");
  }
  let rateScaled: bigint;
  try { rateScaled = parseRateScaled(input.rate); }
  catch { throw new ServiceError("VALIDATION", "Enter a positive exchange rate with at most ten decimal places"); }
  const rate = rateScaled.toString().padStart(11, "0");
  const decimal = `${rate.slice(0, -10)}.${rate.slice(-10)}`;
  await prisma.fxRate.upsert({
    where: {
      userId_fromCurrency_toCurrency_asOfDate: {
        userId,
        fromCurrency: input.fromCurrency,
        toCurrency: input.toCurrency,
        asOfDate: input.asOfDate,
      },
    },
    create: {
      userId,
      fromCurrency: input.fromCurrency,
      toCurrency: input.toCurrency,
      rate: decimal,
      asOfDate: input.asOfDate,
    },
    update: { rate: decimal },
  });
}

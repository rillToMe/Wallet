import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export async function serializableTransaction<T>(work: (tx: Prisma.TransactionClient) => Promise<T>, timeout = 5000): Promise<T> {
  for (let attempt = 0; ; attempt += 1) {
    try { return await prisma.$transaction(work, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: 5000, timeout }); }
    catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2034" || attempt >= 4) throw error;
      await new Promise((resolve) => setTimeout(resolve, 10 * 2 ** attempt));
    }
  }
}

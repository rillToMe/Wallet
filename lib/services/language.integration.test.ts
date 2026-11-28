import { afterEach, describe, expect, it } from "vitest";

const testUrl = process.env.TEST_DATABASE_URL;
if (testUrl) process.env.DATABASE_URL = testUrl;
const { prisma } = await import("../db/prisma");
const { seedDefaultCategories } = await import("./categories");

describe.skipIf(!testUrl)("account language and category preservation", () => {
  const ids: string[] = [];
  afterEach(async () => {
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
    ids.length = 0;
  });

  it("defaults new users to Indonesian and seeds categories in their language", async () => {
    const user = await prisma.user.create({ data: { email: `language-${crypto.randomUUID()}@test.dev`, name: "Language" } });
    ids.push(user.id);
    expect(user.language).toBe("id");
    await seedDefaultCategories(user.id);
    const categories = await prisma.category.findMany({ where: { userId: user.id } });
    expect(categories).toHaveLength(18);
    expect(categories.some((category) => category.name === "Makanan dan minuman")).toBe(true);
    expect(categories.some((category) => category.name === "Uang saku")).toBe(true);
  });

  it("keeps stored category names, number preferences and money when the language changes", async () => {
    const user = await prisma.user.create({ data: { email: `language-en-${crypto.randomUUID()}@test.dev`, name: "Language", language: "en", locale: "id-ID", baseCurrency: "USD", expectedIncomeMinor: 12345n } });
    ids.push(user.id);
    await seedDefaultCategories(user.id);
    const before = await prisma.category.findMany({ where: { userId: user.id }, orderBy: { id: "asc" } });
    expect(before.some((category) => category.name === "Food & Drinks")).toBe(true);
    await prisma.user.update({ where: { id: user.id }, data: { language: "id" } });
    expect(await prisma.category.findMany({ where: { userId: user.id }, orderBy: { id: "asc" } })).toEqual(before);
    expect(await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).toMatchObject({ language: "id", locale: "id-ID", baseCurrency: "USD", expectedIncomeMinor: 12345n });
  });
});

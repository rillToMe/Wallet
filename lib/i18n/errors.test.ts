import { describe, expect, it } from "vitest";
import { z } from "zod";
import { MoneyError, parseMinorUnits } from "../domain/money";
import { ServiceError } from "../services/errors";
import { localizeError } from "./errors";

describe("localized action errors", () => {
  it("translates known service errors and keeps English available", () => {
    const error = new ServiceError("VALIDATION", "Amount must be greater than zero");
    expect(localizeError(error, "id")).toBe("Nominal harus lebih besar dari nol");
    expect(localizeError(error, "en")).toBe("Amount must be greater than zero");
  });
  it("localizes money precision errors without changing validation", () => {
    expect(localizeError(new MoneyError("PRECISION", "IDR accepts at most 0 decimal place(s)"), "id")).toBe("IDR menerima maksimal 0 angka desimal");
    expect(() => parseMinorUnits("1.5", "IDR")).toThrow();
  });
  it("translates Zod's generated errors and field labels", () => {
    const result = z.object({ name: z.string().min(1) }).safeParse({ name: "" });
    expect(result.success).toBe(false);
    if (!result.success) expect(localizeError(result.error, "id")).toBe("Nama: Kolom ini wajib diisi");
  });
  it("uses a localized fallback without exposing unknown messages", () => {
    expect(localizeError(new Error("database-secret"), "id")).toBe("Terjadi kesalahan. Coba lagi.");
    expect(localizeError(new ServiceError("VALIDATION", "unknown-private-message"), "id")).toBe("Terjadi kesalahan. Coba lagi.");
    expect(localizeError({ code: "P2002" }, "id")).toBe("Data dengan rincian ini sudah ada.");
  });
});

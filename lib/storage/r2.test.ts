import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isStorageConfigured } from "./r2";

describe("file storage configuration", () => {
  beforeEach(() => {
    vi.stubEnv("R2_ACCOUNT_ID", "a".repeat(32));
    vi.stubEnv("R2_ACCESS_KEY_ID", "test-access-key");
    vi.stubEnv("R2_SECRET_ACCESS_KEY", "test-secret-key");
    vi.stubEnv("R2_BUCKET_NAME", "");
    vi.stubEnv("R2_BUCKET", "");
  });

  afterEach(() => vi.unstubAllEnvs());

  it("accepts the documented bucket variable", () => {
    vi.stubEnv("R2_BUCKET_NAME", "profile-photos");
    expect(isStorageConfigured()).toBe(true);
  });

  it("accepts R2_BUCKET when R2_BUCKET_NAME is absent or empty", () => {
    vi.stubEnv("R2_BUCKET", "profile-photos");
    expect(isStorageConfigured()).toBe(true);
    vi.stubEnv("R2_BUCKET_NAME", undefined);
    expect(isStorageConfigured()).toBe(true);
  });

  it("keeps uploads disabled when credentials or bucket are missing", () => {
    expect(isStorageConfigured()).toBe(false);
    vi.stubEnv("R2_BUCKET", "profile-photos");
    vi.stubEnv("R2_SECRET_ACCESS_KEY", "");
    expect(isStorageConfigured()).toBe(false);
  });

  it("uses R2_BUCKET_NAME when both bucket variables are set", () => {
    vi.stubEnv("R2_BUCKET_NAME", "no");
    vi.stubEnv("R2_BUCKET", "profile-photos");
    expect(isStorageConfigured()).toBe(false);
  });
});

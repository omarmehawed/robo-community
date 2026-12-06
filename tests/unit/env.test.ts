import { describe, expect, it } from "vitest";
import { EnvValidationError, parseClientEnv, parseServerEnv } from "@/config/env.schema";

describe("Environment validation", () => {
  const validEnv = {
    NODE_ENV: "development",
    APP_URL: "http://localhost:3000",
    NEXT_PUBLIC_APP_URL: "http://localhost:3000",
    DATABASE_URL: "postgresql://robo_app:super_secret_pw@localhost:5432/robo_dev",
    DIRECT_URL: "postgresql://robo_app:super_secret_pw@localhost:5432/robo_dev",
    LOG_LEVEL: "debug",
  };

  it("accepts a valid server environment configuration", () => {
    const parsed = parseServerEnv(validEnv);
    expect(parsed.NODE_ENV).toBe("development");
    expect(parsed.APP_URL).toBe("http://localhost:3000");
    expect(parsed.DATABASE_URL).toContain("robo_dev");
  });

  it("treats empty optional strings as undefined", () => {
    const parsed = parseServerEnv({
      ...validEnv,
      DIRECT_URL: "",
      TEST_DATABASE_URL: "",
      LOG_LEVEL: "",
    });
    expect(parsed.DIRECT_URL).toBeUndefined();
    expect(parsed.TEST_DATABASE_URL).toBeUndefined();
    expect(parsed.LOG_LEVEL).toBeUndefined();
  });

  it("fails with variable names and never leaks secret values", () => {
    const secret = "s3cr3t_value_that_must_never_leak";
    let caught: unknown;
    try {
      parseServerEnv({
        NODE_ENV: "production",
        APP_URL: "not-a-url",
        NEXT_PUBLIC_APP_URL: "http://localhost:3000",
        DATABASE_URL: `mysql://user:${secret}@localhost:3306/db`,
      });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(EnvValidationError);
    const err = caught as EnvValidationError;
    expect(err.missingOrInvalidKeys).toContain("APP_URL");
    expect(err.missingOrInvalidKeys).toContain("DATABASE_URL");
    expect(err.message).not.toContain(secret);
  });

  it("validates client environment variables independently", () => {
    const parsed = parseClientEnv({ NEXT_PUBLIC_APP_URL: "https://robo.example.com" });
    expect(parsed.NEXT_PUBLIC_APP_URL).toBe("https://robo.example.com");

    expect(() => parseClientEnv({ NEXT_PUBLIC_APP_URL: "invalid" })).toThrow(EnvValidationError);
  });
});

import { describe, expect, it } from "vitest";
import { Logger, redactSensitiveData, type LogEntry, type LogSink } from "@/lib/logging";

class MemorySink implements LogSink {
  public readonly entries: LogEntry[] = [];
  write(entry: LogEntry): void {
    this.entries.push(entry);
  }
}

describe("Structured logging and redaction", () => {
  it("redacts sensitive keys and PostgreSQL credentials recursively", () => {
    const redacted = redactSensitiveData({
      user: "alice",
      password: "plain-password",
      nested: {
        authorization: "Bearer secret-jwt",
        databaseUrl: "postgresql://robo_app:topsecret@localhost:5432/robo_dev",
      },
      message: "Failed connecting to postgresql://robo_app:topsecret@localhost:5432/robo_dev",
    }) as Record<string, unknown>;

    expect(redacted.user).toBe("alice");
    expect(redacted.password).toBe("[REDACTED]");
    expect((redacted.nested as Record<string, unknown>).authorization).toBe("[REDACTED]");
    expect((redacted.nested as Record<string, unknown>).databaseUrl).toBe("[REDACTED]");
    expect(redacted.message).toBe(
      "Failed connecting to postgresql://[REDACTED]@localhost:5432/robo_dev",
    );
  });

  it("filters entries below minLevel and attaches child context", () => {
    const sink = new MemorySink();
    const rootLogger = new Logger({ minLevel: "warn", sink });
    const reqLogger = rootLogger.child({ requestId: "req-42" });

    reqLogger.debug("ignored debug");
    reqLogger.info("ignored info");
    reqLogger.warn("handled warning", { token: "abc123" });
    reqLogger.error("server failure");

    expect(sink.entries).toHaveLength(2);
    expect(sink.entries[0]?.level).toBe("warn");
    expect(sink.entries[0]?.context).toEqual({
      requestId: "req-42",
      token: "[REDACTED]",
    });
    expect(sink.entries[1]?.level).toBe("error");
  });
});

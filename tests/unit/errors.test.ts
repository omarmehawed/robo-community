import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  ConflictError,
  DatabaseError,
  InternalError,
  NotFoundError,
  ValidationError,
  normalizeError,
} from "@/lib/errors";
import { jsonError } from "@/lib/http";

describe("Centralized error handling", () => {
  it("normalizes ZodError into ValidationError with field details", () => {
    const schema = z.object({ email: z.email() });
    const parsed = schema.safeParse({ email: "not-an-email" });
    expect(parsed.success).toBe(false);
    if (parsed.success) return;

    const appError = normalizeError(parsed.error);
    expect(appError).toBeInstanceOf(ValidationError);
    expect(appError.httpStatus).toBe(422);
    expect(appError.expose).toBe(true);
    expect(appError.details).toHaveProperty("fields.email");
  });

  it("maps Prisma known errors to domain AppErrors", () => {
    const uniqueErr = normalizeError({
      name: "PrismaClientKnownRequestError",
      code: "P2002",
    });
    expect(uniqueErr).toBeInstanceOf(ConflictError);
    expect(uniqueErr.httpStatus).toBe(409);

    const notFoundErr = normalizeError({
      name: "PrismaClientKnownRequestError",
      code: "P2025",
    });
    expect(notFoundErr).toBeInstanceOf(NotFoundError);
    expect(notFoundErr.httpStatus).toBe(404);

    const connErr = normalizeError({
      name: "PrismaClientInitializationError",
      code: "P1001",
    });
    expect(connErr).toBeInstanceOf(DatabaseError);
    expect(connErr.httpStatus).toBe(503);
    expect(connErr.expose).toBe(false);
  });

  it("hides internal messages and stack traces in HTTP error responses", async () => {
    const raw = new Error("SELECT * FROM secrets WHERE password = 'leaked'");
    const normalized = normalizeError(raw);
    expect(normalized).toBeInstanceOf(InternalError);

    const response = jsonError(normalized, "req-123");
    expect(response.status).toBe(500);
    expect(response.headers.get("x-request-id")).toBe("req-123");

    const body = (await response.json()) as {
      success: boolean;
      error: { code: string; message: string; requestId: string; stack?: string };
    };
    expect(body.success).toBe(false);
    expect(body.error.code).toBe("INTERNAL_ERROR");
    expect(body.error.requestId).toBe("req-123");
    expect(body.error.message).not.toContain("leaked");
    expect(body.error.stack).toBeUndefined();
  });
});

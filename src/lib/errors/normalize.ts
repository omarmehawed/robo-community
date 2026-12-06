import { ZodError } from "zod";
import {
  AppError,
  ConflictError,
  DatabaseError,
  InternalError,
  NotFoundError,
  ValidationError,
} from "./app-error";

interface PrismaLikeError {
  name?: string;
  code?: string;
  meta?: Record<string, unknown>;
}

function isPrismaLikeError(error: unknown): error is PrismaLikeError {
  return (
    typeof error === "object" &&
    error !== null &&
    ("code" in error || "name" in error) &&
    typeof (error as PrismaLikeError).name === "string" &&
    (error as PrismaLikeError).name!.startsWith("PrismaClient")
  );
}

/**
 * Converts any thrown value (AppError, ZodError, Prisma error, or unknown error)
 * into a safe, typed AppError without leaking internal details or stack traces.
 */
export function normalizeError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }

  if (error instanceof ZodError) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of error.issues) {
      const path = issue.path.length > 0 ? issue.path.join(".") : "_root";
      const list = fieldErrors[path] ?? [];
      list.push(issue.message);
      fieldErrors[path] = list;
    }
    return new ValidationError("Request validation failed.", { fields: fieldErrors }, error);
  }

  if (isPrismaLikeError(error)) {
    switch (error.code) {
      case "P2002":
        return new ConflictError(
          "A record with the same unique value already exists.",
          undefined,
          error,
        );
      case "P2025":
        return new NotFoundError("The requested record does not exist.", error);
      case "P2003":
        return new ValidationError("Referenced record does not exist.", undefined, error);
      case "P1000":
      case "P1001":
      case "P1002":
      case "P1008":
      case "P1017":
        return new DatabaseError("Database connection failed.", error);
      default:
        return new DatabaseError("A database error occurred.", error);
    }
  }

  return new InternalError("An unexpected internal error occurred.", error);
}

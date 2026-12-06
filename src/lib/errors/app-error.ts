export type ErrorCode =
  | "VALIDATION_ERROR"
  | "AUTHENTICATION_ERROR"
  | "AUTHORIZATION_ERROR"
  | "NOT_FOUND"
  | "CONFLICT"
  | "DATABASE_ERROR"
  | "EXTERNAL_SERVICE_ERROR"
  | "INTERNAL_ERROR";

export interface AppErrorOptions {
  code: ErrorCode;
  httpStatus: number;
  message: string;
  expose?: boolean;
  details?: Record<string, unknown>;
  cause?: unknown;
}

export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly httpStatus: number;
  public readonly expose: boolean;
  public readonly details?: Record<string, unknown>;

  constructor(options: AppErrorOptions) {
    super(options.message, { cause: options.cause });
    this.name = new.target.name;
    this.code = options.code;
    this.httpStatus = options.httpStatus;
    this.expose = options.expose ?? options.httpStatus < 500;
    if (options.details !== undefined) {
      this.details = options.details;
    }
  }
}

export class ValidationError extends AppError {
  constructor(
    message = "Invalid request input.",
    details?: Record<string, unknown>,
    cause?: unknown,
  ) {
    super({
      code: "VALIDATION_ERROR",
      httpStatus: 422,
      message,
      expose: true,
      ...(details !== undefined ? { details } : {}),
      ...(cause !== undefined ? { cause } : {}),
    });
  }
}

export class AuthenticationError extends AppError {
  constructor(message = "Authentication required.", cause?: unknown) {
    super({
      code: "AUTHENTICATION_ERROR",
      httpStatus: 401,
      message,
      expose: true,
      ...(cause !== undefined ? { cause } : {}),
    });
  }
}

export class AuthorizationError extends AppError {
  constructor(message = "You do not have permission to perform this action.", cause?: unknown) {
    super({
      code: "AUTHORIZATION_ERROR",
      httpStatus: 403,
      message,
      expose: true,
      ...(cause !== undefined ? { cause } : {}),
    });
  }
}

export class NotFoundError extends AppError {
  constructor(message = "The requested resource was not found.", cause?: unknown) {
    super({
      code: "NOT_FOUND",
      httpStatus: 404,
      message,
      expose: true,
      ...(cause !== undefined ? { cause } : {}),
    });
  }
}

export class ConflictError extends AppError {
  constructor(
    message = "A conflicting resource already exists.",
    details?: Record<string, unknown>,
    cause?: unknown,
  ) {
    super({
      code: "CONFLICT",
      httpStatus: 409,
      message,
      expose: true,
      ...(details !== undefined ? { details } : {}),
      ...(cause !== undefined ? { cause } : {}),
    });
  }
}

export class DatabaseError extends AppError {
  constructor(message = "Database service is temporarily unavailable.", cause?: unknown) {
    super({
      code: "DATABASE_ERROR",
      httpStatus: 503,
      message,
      expose: false,
      ...(cause !== undefined ? { cause } : {}),
    });
  }
}

export class ExternalServiceError extends AppError {
  constructor(message = "An upstream service failed to respond.", cause?: unknown) {
    super({
      code: "EXTERNAL_SERVICE_ERROR",
      httpStatus: 502,
      message,
      expose: false,
      ...(cause !== undefined ? { cause } : {}),
    });
  }
}

export class InternalError extends AppError {
  constructor(message = "An unexpected internal error occurred.", cause?: unknown) {
    super({
      code: "INTERNAL_ERROR",
      httpStatus: 500,
      message,
      expose: false,
      ...(cause !== undefined ? { cause } : {}),
    });
  }
}

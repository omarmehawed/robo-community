import { NextResponse } from "next/server";
import { type AppError, type ErrorCode } from "@/lib/errors";

export interface ApiSuccessResponse<TData, TMeta = Record<string, unknown>> {
  success: true;
  data: TData;
  meta?: TMeta;
}

export interface ApiErrorPayload {
  code: ErrorCode;
  message: string;
  details?: Record<string, unknown>;
  requestId: string;
}

export interface ApiErrorResponse {
  success: false;
  error: ApiErrorPayload;
}

export type ApiResponse<TData, TMeta = Record<string, unknown>> =
  ApiSuccessResponse<TData, TMeta> | ApiErrorResponse;

/**
 * Standard return shape for Next.js Server Actions in future modules.
 */
export type ActionResult<TData> =
  | { success: true; data: TData }
  | {
      success: false;
      error: { code: ErrorCode; message: string; details?: Record<string, unknown> };
    };

export function jsonSuccess<TData, TMeta = Record<string, unknown>>(
  data: TData,
  options?: { status?: number; meta?: TMeta; headers?: HeadersInit },
): NextResponse<ApiSuccessResponse<TData, TMeta>> {
  const body: ApiSuccessResponse<TData, TMeta> = {
    success: true,
    data,
    ...(options?.meta !== undefined ? { meta: options.meta } : {}),
  };

  return NextResponse.json(body, {
    status: options?.status ?? 200,
    ...(options?.headers !== undefined ? { headers: options.headers } : {}),
  });
}

export function jsonError(
  appError: AppError,
  requestId: string,
  headers?: HeadersInit,
): NextResponse<ApiErrorResponse> {
  const message = appError.expose ? appError.message : "An unexpected error occurred.";
  const payload: ApiErrorPayload = {
    code: appError.code,
    message,
    requestId,
    ...(appError.expose && appError.details !== undefined ? { details: appError.details } : {}),
  };

  return NextResponse.json(
    {
      success: false,
      error: payload,
    },
    {
      status: appError.httpStatus,
      headers: {
        "x-request-id": requestId,
        ...headers,
      },
    },
  );
}

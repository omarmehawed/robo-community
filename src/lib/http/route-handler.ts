import { randomUUID } from "node:crypto";
import { type NextRequest, type NextResponse } from "next/server";
import { normalizeError } from "@/lib/errors";
import { logger, type Logger } from "@/lib/logging";
import { jsonError } from "./response";

export interface RouteContext<TParams = Record<string, string>> {
  requestId: string;
  logger: Logger;
  params: TParams;
}

export type RouteHandler<TParams = Record<string, string>> = (
  request: NextRequest,
  context: RouteContext<TParams>,
) => Promise<NextResponse>;

/**
 * Wraps Next.js Route Handlers with:
 *  - Request ID propagation (x-request-id)
 *  - Scoped structured logger
 *  - Centralized error normalization and safe HTTP error responses
 */
export function withRouteHandler<TParams = Record<string, string>>(handler: RouteHandler<TParams>) {
  return async (
    request: NextRequest,
    routeParams?: { params: Promise<TParams> },
  ): Promise<NextResponse> => {
    const requestId = request.headers.get("x-request-id") ?? randomUUID();
    const requestLogger = logger.child({
      requestId,
      method: request.method,
      path: request.nextUrl.pathname,
    });

    try {
      const resolvedParams = routeParams?.params ? await routeParams.params : ({} as TParams);

      const response = await handler(request, {
        requestId,
        logger: requestLogger,
        params: resolvedParams,
      });

      response.headers.set("x-request-id", requestId);
      return response;
    } catch (error: unknown) {
      const appError = normalizeError(error);

      if (appError.httpStatus >= 500) {
        requestLogger.error("Unhandled route handler error", {
          code: appError.code,
          httpStatus: appError.httpStatus,
          cause: appError.cause ?? appError.message,
        });
      } else {
        requestLogger.warn("Handled client error", {
          code: appError.code,
          httpStatus: appError.httpStatus,
          message: appError.message,
        });
      }

      return jsonError(appError, requestId);
    }
  };
}

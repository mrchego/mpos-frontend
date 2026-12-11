// lib/apollo/errors.ts
//
// One place that turns anything Apollo can throw into the shape the app already understands
// (message / code / retryAfter). The backend reports problems in three different ways:
//
//   1. HTTP 200 + { errors: [...] }        -> CombinedGraphQLErrors (resolver errors, partly-run requests)
//   2. HTTP 429/403/404 + JSON body        -> ServerError (rate limit before anything ran, missing header...)
//   3. No response at all                  -> TypeError / AbortError (offline, DNS, timeout)

import { CombinedGraphQLErrors, ServerError } from "@apollo/client";

export type ErrorInfo = {
  message: string;
  code?: string;
  retryAfter?: number;
  /** HTTP status, when the server answered with a non-200. */
  status?: number;
  /** True when no usable response came back (offline, timeout, aborted connection). */
  network: boolean;
};

function positiveNumber(v: unknown): number | undefined {
  const n = typeof v === "string" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.ceil(n) : undefined;
}

function firstGraphQLError(body: unknown): { message?: string; extensions?: Record<string, any> } | undefined {
  const errors = (body as { errors?: unknown })?.errors;
  return Array.isArray(errors) ? errors[0] : undefined;
}

export function describeError(error: unknown): ErrorInfo {
  if (CombinedGraphQLErrors.is(error)) {
    const first = error.errors[0];
    return {
      message: first?.message ?? "Something went wrong.",
      code: first?.extensions?.code as string | undefined,
      retryAfter: positiveNumber(first?.extensions?.retryAfter),
      network: false,
    };
  }

  if (ServerError.is(error)) {
    let first: ReturnType<typeof firstGraphQLError>;
    try {
      first = firstGraphQLError(JSON.parse(error.bodyText));
    } catch {
      /* body was not JSON (proxy error page, etc.) */
    }
    const headerRetry = positiveNumber(error.response?.headers?.get("Retry-After"));
    return {
      message: first?.message ?? `The server returned an error (${error.statusCode}).`,
      code: (first?.extensions?.code as string | undefined) ?? (error.statusCode === 429 ? "RATE_LIMITED" : undefined),
      retryAfter: positiveNumber(first?.extensions?.retryAfter) ?? headerRetry,
      status: error.statusCode,
      network: false,
    };
  }

  const name = (error as { name?: string } | null)?.name;
  if (error instanceof TypeError || name === "AbortError" || name === "TimeoutError") {
    return {
      message: name === "TimeoutError" ? "The request timed out. Please try again." : "Network error. Check your connection and try again.",
      code: "NETWORK_ERROR",
      network: true,
    };
  }

  return { message: error instanceof Error ? error.message : "Something went wrong.", network: false };
}
// lib/pos/errors.ts
import { GraphQLError, toGraphQLError } from "../graphql-client";

export type PosError = { message: string; code?: string; field?: string; retryAfter?: number };

/** True when the server says this browser is not (or no longer) a paired device. */
export function isUnpaired(e: unknown): boolean {
  const g = e instanceof GraphQLError ? e : toGraphQLError(e);
  return g.code === "DEVICE_NOT_PAIRED" || /no longer paired|isn't paired|not paired/i.test(g.message);
}

export function toPosError(e: unknown): PosError {
  const g = e instanceof GraphQLError ? e : toGraphQLError(e);
  return { message: g.message, code: g.code, field: g.field, retryAfter: g.retryAfter };
}

/** First error of a mutation payload, in the same shape thrown errors use. */
export function firstPayloadError(errors?: { message: string; code?: string; field?: string }[] | null): PosError {
  const e = errors?.[0];
  return { message: e?.message ?? "Something went wrong. Please try again.", code: e?.code, field: e?.field };
}

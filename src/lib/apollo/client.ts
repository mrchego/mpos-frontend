// lib/apollo/client.ts
//
// The single Apollo Client for the app (Apollo Client 4).
//
// Request pipeline, outermost first:
//
//   RetryLink       re-sends a failed operation (policy below)
//   SetContextLink  per-request URL + headers: tenant URL, Apollo-Require-Preflight, X-Branch-Id
//   UploadHttpLink  the network call; JSON normally, multipart automatically when variables
//                   contain a File/Blob (replaces gqlUpload's hand-built FormData)
//
// SetContextLink sits INSIDE the retry link on purpose: every attempt re-reads the branch header,
// so a retry can never go out with a stale branch.

import { ApolloClient, ApolloLink, InMemoryCache } from "@apollo/client";
import { SetContextLink } from "@apollo/client/link/context";
import { RetryLink } from "@apollo/client/link/retry";
import UploadHttpLink from "apollo-upload-client/UploadHttpLink.mjs";

import { graphqlUrl } from "../tenant";
import { branchHeaders } from "../branch-store";
import { describeError } from "./errors";
import { operationKind } from "./documents";
import {
  RemoveTypenameFromVariablesLink,
  KEEP,
} from "@apollo/client/link/remove-typename";

// ---- retry policy ---------------------------------------------------------------------------
//
// Reads (queries) are safe to repeat, so they retry on network failures, 502/503/504 and on a
// rate-limit rejection that the server says is short.
//
// Mutations NEVER retry automatically:
//   - after a network error we cannot know whether the server already applied them;
//   - on RATE_LIMITED your forms already show a "Try again in Ns" countdown, and silently
//     retrying would hide it and feed the escalating-penalty limiter for login/OTP routes.

const MAX_RETRIES = 2;
/** Longest Retry-After we are willing to wait on silently. Longer ones go to the UI. */
const MAX_SILENT_WAIT_S = 5;
const TRANSIENT_STATUS = new Set([502, 503, 504]);

const retryLink = new RetryLink({
  attempts: (attempt, operation, error) => {
    if (attempt > MAX_RETRIES) return false;
    if (operationKind(operation.query) !== "query") return false;

    const info = describeError(error);
    if (info.status === 429 && info.code === "RATE_LIMITED") {
      // 429 means the limiter rejected the request before any field ran.
      return (info.retryAfter ?? 1) <= MAX_SILENT_WAIT_S;
    }
    return (
      info.network ||
      (info.status !== undefined && TRANSIENT_STATUS.has(info.status))
    );
  },
  delay: (attempt, _operation, error) => {
    const info = describeError(error);
    if (info.retryAfter) return info.retryAfter * 1000 + Math.random() * 250;
    // exponential backoff with jitter: ~300ms, ~600ms (capped at 4s)
    return (
      Math.min(300 * 2 ** (attempt - 1), 4000) * (0.75 + Math.random() * 0.5)
    );
  },
});

// ---- per-request URL + headers ----------------------------------------------------------------

const contextLink = new SetContextLink((prev) => ({
  // The API origin depends on the tenant subdomain, so it is resolved per request.
  uri: graphqlUrl(),
  headers: {
    ...prev.headers,
    // Required by RequireGraphQLPreflightMiddleware (CSRF guard for sibling tenant subdomains).
    "Apollo-Require-Preflight": "true",
    // Empty until a branch is chosen; read fresh on every attempt.
    ...branchHeaders(),
  },
}));


// Apollo adds __typename to every object it returns. If a form sends such an object back as
// mutation input, the server rejects it ("Field '__typename' is not defined by type ...Input").
// Strip it from all variables, but leave JSON-scalar variables (e.g. `appearance`) untouched.
const removeTypenameLink = new RemoveTypenameFromVariablesLink({
  except: { JSON: KEEP },
});

// ---- network ----------------------------------------------------------------------------------

const REQUEST_TIMEOUT_MS = 30_000;
const UPLOAD_TIMEOUT_MS = 120_000;

/** A hung connection should fail (and retry, for queries) instead of waiting forever. */
const fetchWithTimeout: typeof fetch = (input, init) => {
  const controller = new AbortController();
  const REGISTER_TIMEOUT_MS = 180_000;

  const ms =
    init?.body instanceof FormData
      ? UPLOAD_TIMEOUT_MS
      : typeof init?.body === "string" && init.body.includes("registerCompany")
        ? REGISTER_TIMEOUT_MS
        : REQUEST_TIMEOUT_MS;
  console.debug("gql timeout ms:", ms, typeof init?.body);
  const timer = setTimeout(
    () =>
      controller.abort(new DOMException("Request timed out", "TimeoutError")),
    ms,
  );
  const upstream = init?.signal;
  if (upstream) {
    if (upstream.aborted) controller.abort(upstream.reason);
    else
      upstream.addEventListener(
        "abort",
        () => controller.abort(upstream.reason),
        { once: true },
      );
  }
  return fetch(input, { ...init, signal: controller.signal }).finally(() =>
    clearTimeout(timer),
  );
};

const httpLink = new UploadHttpLink({
  uri: graphqlUrl, // fallback only; contextLink sets the real URL on every operation
  credentials: "include", // the session cookie travels with every request
  fetch: fetchWithTimeout,
});

// ---- client -----------------------------------------------------------------------------------

function makeClient() {
  return new ApolloClient({
    link: ApolloLink.from([retryLink, removeTypenameLink, contextLink, httpLink]),
    cache: new InMemoryCache(),
    // Identical in-flight queries share one HTTP request (default true; stated because the
    // dashboard mounts several components that ask for the same data at once).
    queryDeduplication: true,
    defaultOptions: {
      // Show cached data instantly, then confirm with the server once. nextFetchPolicy stops
      // later re-renders from hitting the network again.
      watchQuery: {
        fetchPolicy: "cache-and-network",
        nextFetchPolicy: "cache-first",
      },
      // One-off client.query() calls (gqlFetch) always ask the server, as before.
      query: { fetchPolicy: "network-only" },
    },
  });
}

let browserClient: ApolloClient | undefined;

/** One client per browser tab. On the server a fresh one each call, so nothing is shared between users. */
export function getApolloClient(): ApolloClient {
  if (typeof window === "undefined") return makeClient();
  return (browserClient ??= makeClient());
}

/**
 * Drop every cached result. Call it whenever the answer to "what does this query return?" changes
 * without the query changing: login, logout, switching branch. In-flight requests are cancelled.
 * (clearStore, not resetStore: resetStore would immediately re-run every active query.)
 */
export async function clearApolloCache(): Promise<void> {
  if (!browserClient) return;
  await browserClient.clearStore();
}

/**
 * Wipe the cache AND re-run every query that is currently on screen. Use it when data changed
 * server-side in a way that touches many queries at once (e.g. a currency conversion rewrites
 * every money amount). Replaces SWR's `mutate(() => true)`.
 */
export async function refreshApolloCache(): Promise<void> {
  if (!browserClient) return;
  try {
    await browserClient.resetStore();
  } catch {
    /* an active query that fails to reload reports its own error through its hook */
  }
}

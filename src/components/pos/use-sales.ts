"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";

import { gqlFetch } from "@/lib/graphql-client";
import { formatMoney, type MoneyInput } from "@/lib/money";
import { firstPayloadError, toPosError } from "@/lib/pos/errors";
import { MENU_QUERY, type Menu, type Order, type SalesPayload } from "@/lib/pos/sales";
import { useActingApproval } from "./acting-approval-provider";

/** Load a query and keep it fresh. Other tills and the kitchen change the data under us. */
export function useLive<T>(query: string, variables?: Record<string, unknown>, everyMs = 0) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string>();
  const key = JSON.stringify(variables ?? {});

  const refresh = useCallback(async () => {
    try {
      setData(await gqlFetch<T>(query, JSON.parse(key)));
      setError(undefined);
    } catch (e) {
      setError(toPosError(e).message);
    }
  }, [query, key]);

  useEffect(() => {
    setData(null);
    void refresh();
    if (!everyMs) return;
    const timer = setInterval(() => {
      if (!document.hidden) void refresh();
    }, everyMs);
    return () => clearInterval(timer);
  }, [refresh, everyMs]);

  return { data, error, refresh };
}

/** The menu, plus money formatting in the company's currency (POS can't read back-office settings). */
export function useMenu() {
  const { data, error, refresh } = useLive<{ posMenu: Menu }>(MENU_QUERY, undefined, 60_000);
  const menu = data?.posMenu ?? null;
  const money = useCallback(
    (v: MoneyInput) =>
      menu ? formatMoney(v, { currency: menu.currency, decimals: menu.decimals }) : String(v ?? ""),
    [menu],
  );
  return { menu, money, error, refresh };
}

/**
 * Run a sales mutation. `field` is the mutation's root field.
 * With `signed`, the waiter's PIN approval is attached on a shared terminal (and asked for again
 * if the server says it expired). Returns null if cancelled or refused (a toast says why).
 */
export function useSalesAction() {
  const { requestApproval } = useActingApproval();
  const [busy, setBusy] = useState(false);

  const run = useCallback(
    async (
      document: string,
      field: string,
      variables: Record<string, unknown>,
      { signed = false }: { signed?: boolean } = {},
    ): Promise<{ order: Order | null } | null> => {
      setBusy(true);
      try {
        for (let attempt = 0; attempt < 2; attempt++) {
          let vars = variables;
          if (signed) {
            const who = await requestApproval({ fresh: attempt > 0 });
            if (!who) return null;
            vars = { input: { ...(variables.input as object), actingToken: who.token } };
          }
          const d = await gqlFetch<Record<string, SalesPayload>>(document, vars);
          const result = d[field];
          if (result.success) return { order: result.order ?? null };
          const problem = firstPayloadError(result.errors);
          if (signed && attempt === 0 && problem.code === "ACTING_PIN_REQUIRED") continue;
          toast.error(problem.message);
          return null;
        }
        return null;
      } catch (e) {
        toast.error(toPosError(e).message);
        return null;
      } finally {
        setBusy(false);
      }
    },
    [requestApproval],
  );

  return { run, busy };
}

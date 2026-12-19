// components/pos/pos-auth-provider.tsx
"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { clearGraphQLCache, gqlFetch } from "@/lib/graphql-client";
import { isTenantHost } from "@/lib/pos/urls";
import {
  POS_LOGIN_MUTATION,
  POS_LOGOUT_MUTATION,
  POS_SESSION_QUERY,
  type PosSession,
} from "@/lib/pos/documents";
import { firstPayloadError, isUnpaired, toPosError, type PosError } from "@/lib/pos/errors";

type LoginResult = { ok: true; session: PosSession } | { ok: false; error: PosError };

type PosAuthValue = {
  session: PosSession | null;
  loading: boolean;
  /** The server says this browser is not (or no longer) a paired device. */
  unpaired: boolean;
  refresh: () => Promise<PosSession | null>;
  login: (handle: string, pin: string) => Promise<LoginResult>;
  logout: () => Promise<void>;
  setSession: (s: PosSession | null) => void;
  can: (permission: string) => boolean;
};

const Ctx = createContext<PosAuthValue | null>(null);

export function PosAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<PosSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [unpaired, setUnpaired] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const d = await gqlFetch<{ posSession: PosSession | null }>(POS_SESSION_QUERY);
      setSession(d.posSession);
      setUnpaired(false);
      return d.posSession;
    } catch (e) {
      if (isUnpaired(e)) setUnpaired(true);
      setSession(null);
      return null;
    }
  }, []);

  useEffect(() => {
    // On the bare platform domain there is no company, so there is nothing to ask the server.
    if (!isTenantHost()) {
      setLoading(false);
      return;
    }
    void refresh().finally(() => setLoading(false));
  }, [refresh]);

  // Coming back to the app (tablet woke up, tab switched): confirm the session is still alive.
  useEffect(() => {
    if (!session) return;
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [session, refresh]);

  const login = useCallback(async (handle: string, pin: string): Promise<LoginResult> => {
    try {
      const d = await gqlFetch<{
        posLogin: { success: boolean; session: PosSession | null; errors?: { message: string; code?: string }[] };
      }>(POS_LOGIN_MUTATION, { input: { handle, pin } });
      if (!d.posLogin.success || !d.posLogin.session) return { ok: false, error: firstPayloadError(d.posLogin.errors) };
      await clearGraphQLCache(); // a new person: nothing cached for the last one may show
      setSession(d.posLogin.session);
      setUnpaired(false);
      return { ok: true, session: d.posLogin.session };
    } catch (e) {
      if (isUnpaired(e)) setUnpaired(true);
      return { ok: false, error: toPosError(e) };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await gqlFetch(POS_LOGOUT_MUTATION);
    } finally {
      await clearGraphQLCache();
      setSession(null);
    }
  }, []);

  const value = useMemo<PosAuthValue>(
    () => ({
      session,
      loading,
      unpaired,
      refresh,
      login,
      logout,
      setSession,
      can: (p) => !!session?.permissions.includes(p),
    }),
    [session, loading, unpaired, refresh, login, logout],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePosAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("usePosAuth must be used within PosAuthProvider");
  return ctx;
}

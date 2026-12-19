// components/pos/acting-approval-provider.tsx
"use client";

/**
 * Shared terminal: one signed-in operator, but each action is recorded under the PIN of the
 * waiter who did it (that is what commission is paid on).
 *
 *   const { requestApproval } = useActingApproval();
 *   const who = await requestApproval();        // opens the PIN dialog on a shared terminal
 *   if (!who) return;                            // cancelled
 *   await gqlFetch(ADD_ITEM, { input: { ..., actingToken: who.token } });
 *
 * On a personal phone it resolves at once with the signed-in waiter and no token, so the same
 * call site works on both kinds of device.
 */

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { gqlFetch } from "@/lib/graphql-client";
import {
  POS_ACTING_ROSTER_QUERY,
  VERIFY_ACTING_PIN_MUTATION,
  type PosActingApproval,
  type PosRosterEntry,
} from "@/lib/pos/documents";
import { firstPayloadError, toPosError } from "@/lib/pos/errors";
import { PinPad } from "./pin-pad";
import { usePosAuth } from "./pos-auth-provider";
import { useRetryCountdown } from "./use-retry-countdown";
import { WaiterTile } from "./waiter-tile";

export type ActingWho = { token: string | null; waiterName: string };
type Cached = PosActingApproval & { until: number };

const Ctx = createContext<{ requestApproval: (opts?: { fresh?: boolean }) => Promise<ActingWho | null> } | null>(null);

export function ActingApprovalProvider({ children }: { children: ReactNode }) {
  const { session } = usePosAuth();
  const [open, setOpen] = useState(false);
  const resolver = useRef<((who: ActingWho | null) => void) | null>(null);
  const cache = useRef<Cached | null>(null);

  const finish = (who: ActingWho | null) => {
    resolver.current?.(who);
    resolver.current = null;
    setOpen(false);
  };

  const requestApproval = useCallback(
    (opts?: { fresh?: boolean }) => {
      if (!session) return Promise.resolve(null);
      if (session.mode !== "station") return Promise.resolve({ token: null, waiterName: session.displayName });
      const c = cache.current;
      // A recent approval can be reused (the server enforces the same short window), unless the
      // caller wants a fresh PIN for this particular action.
      if (!opts?.fresh && c && c.until > Date.now() + 2000) return Promise.resolve({ token: c.token, waiterName: c.waiterName });
      return new Promise<ActingWho | null>((resolve) => {
        resolver.current = resolve;
        setOpen(true);
      });
    },
    [session],
  );

  // A different operator signs in: nobody may inherit the last person's approval.
  useEffect(() => {
    cache.current = null;
  }, [session?.userId]);

  return (
    <Ctx.Provider value={{ requestApproval }}>
      {children}
      <Dialog open={open} onOpenChange={(o) => !o && finish(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Who is this for?</DialogTitle>
          </DialogHeader>
          {open && (
            <ApprovalBody
              onApproved={(a) => {
                cache.current = { ...a, until: Date.now() + a.expiresInSeconds * 1000 };
                finish({ token: a.token, waiterName: a.waiterName });
              }}
              onCancel={() => finish(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </Ctx.Provider>
  );
}

function ApprovalBody({ onApproved, onCancel }: { onApproved: (a: PosActingApproval) => void; onCancel: () => void }) {
  const [roster, setRoster] = useState<PosRosterEntry[] | null>(null);
  const [handle, setHandle] = useState<string | null>(null);
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [wait, setWait] = useRetryCountdown();

  useEffect(() => {
    gqlFetch<{ posActingRoster: PosRosterEntry[] }>(POS_ACTING_ROSTER_QUERY)
      .then((d) => setRoster(d.posActingRoster))
      .catch((e) => {
        setRoster([]);
        setError(toPosError(e).message);
      });
  }, []);

  const submit = async () => {
    if (!handle || busy || wait > 0) return;
    setBusy(true);
    setError(undefined);
    try {
      const d = await gqlFetch<{
        verifyActingPin: { success: boolean; approval: PosActingApproval | null; errors?: { message: string; code?: string }[] };
      }>(VERIFY_ACTING_PIN_MUTATION, { input: { handle, pin } });
      if (d.verifyActingPin.success && d.verifyActingPin.approval) return onApproved(d.verifyActingPin.approval);
      setError(firstPayloadError(d.verifyActingPin.errors).message);
    } catch (e) {
      const pe = toPosError(e);
      if (pe.code === "RATE_LIMITED" && pe.retryAfter) setWait(pe.retryAfter);
      setError(pe.message);
    } finally {
      setPin("");
      setBusy(false);
    }
  };

  if (roster === null) return <p className="py-8 text-center text-sm text-muted-foreground">Loading waiters…</p>;

  if (!handle) {
    return (
      <div className="space-y-4">
        {roster.length === 0 ? (
          <p className="text-sm text-muted-foreground">{error ?? "No waiters can post from this terminal yet."}</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {roster.map((w) => (
              <WaiterTile key={w.handle} name={w.displayName} onClick={() => setHandle(w.handle)} />
            ))}
          </div>
        )}
        <Button variant="outline" className="w-full" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    );
  }

  const who = roster.find((w) => w.handle === handle)?.displayName ?? handle;
  return (
    <div className="space-y-2">
      <p className="text-center text-sm text-muted-foreground">
        {who}, enter your PIN{" "}
        <button type="button" className="underline" onClick={() => { setHandle(null); setPin(""); setError(undefined); }}>
          Not you?
        </button>
      </p>
      <PinPad
        value={pin}
        onChange={setPin}
        onSubmit={submit}
        busy={busy}
        disabled={wait > 0}
        error={wait > 0 ? `Too many tries. Wait ${wait}s.` : error}
        submitLabel="Confirm"
      />
      <Button variant="ghost" className="w-full" onClick={onCancel}>
        Cancel
      </Button>
    </div>
  );
}

export function useActingApproval() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useActingApproval must be used within ActingApprovalProvider");
  return ctx;
}

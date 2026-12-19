// app/pos/login/page.tsx
//
// Name + PIN on a paired device. Tap your name (or type it), then your PIN. The server counts
// wrong PINs per waiter and locks them after a few tries, so a guess costs the guesser.
"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Loading } from "@/components/loading";
import { PinPad } from "@/components/pos/pin-pad";
import { usePosAuth } from "@/components/pos/pos-auth-provider";
import { useRetryCountdown } from "@/components/pos/use-retry-countdown";
import { WaiterTile } from "@/components/pos/waiter-tile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { gqlFetch } from "@/lib/graphql-client";
import {
  POS_DEVICE_STATUS_QUERY,
  POS_ROSTER_QUERY,
  type PosDeviceStatus,
  type PosRosterEntry,
} from "@/lib/pos/documents";
import { isUnpaired } from "@/lib/pos/errors";
import { isTenantHost } from "@/lib/pos/urls";

export default function PosLoginPage() {
  const router = useRouter();
  const { session, loading, login } = usePosAuth();
  const [status, setStatus] = useState<PosDeviceStatus | null>(null);
  const [roster, setRoster] = useState<PosRosterEntry[] | null>(null);
  const [typing, setTyping] = useState(false);
  const [handle, setHandle] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useRetryCountdown();

  // Already signed in (e.g. pressed back): go to work.
  useEffect(() => {
    if (!loading && session) router.replace(session.mustChangePin ? "/pos/change-pin" : "/pos/sell");
  }, [loading, session, router]);

  useEffect(() => {
    if (!isTenantHost()) return void router.replace("/pos/find");
    (async () => {
      try {
        const s = await gqlFetch<{ posDeviceStatus: PosDeviceStatus }>(POS_DEVICE_STATUS_QUERY);
        if (!s.posDeviceStatus.paired) return router.replace("/pos/pair");
        setStatus(s.posDeviceStatus);
        const r = await gqlFetch<{ posRoster: PosRosterEntry[] }>(POS_ROSTER_QUERY);
        setRoster(r.posRoster);
        if (r.posRoster.length === 1) setHandle(r.posRoster[0].handle); // a phone assigned to one waiter
        if (r.posRoster.length === 0) setTyping(true);
      } catch (e) {
        if (isUnpaired(e)) router.replace("/pos/pair");
        else {
          setRoster([]);
          setTyping(true);
        }
      }
    })();
  }, [router]);

  const submit = async () => {
    if (!handle.trim() || busy || wait > 0) return;
    setBusy(true);
    setError(undefined);
    const r = await login(handle.trim(), pin);
    setBusy(false);
    setPin("");
    if (r.ok) return router.replace(r.session.mustChangePin ? "/pos/change-pin" : "/pos/sell");
    if (r.error.code === "RATE_LIMITED" && r.error.retryAfter) setWait(r.error.retryAfter);
    setError(r.error.message);
  };

  if (!status || roster === null) return <Loading />;

  const chosen = roster.find((w) => w.handle === handle);
  const showPad = !!handle.trim() && (!typing || handle.trim().length >= 2);

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-8">
      <header className="mb-6 text-center">
        <h1 className="text-3xl font-semibold tracking-tight">{chosen ? `Hi ${chosen.displayName}` : "Who's working?"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {status.deviceName} · {status.branchName}
        </p>
      </header>

      {!handle && !typing && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {roster.map((w) => (
              <WaiterTile key={w.handle} name={w.displayName} onClick={() => setHandle(w.handle)} />
            ))}
          </div>
          <Button variant="ghost" className="w-full" onClick={() => setTyping(true)}>
            My name isn't here
          </Button>
        </div>
      )}

      {typing && !chosen && (
        <div className="mb-4 space-y-2">
          <label htmlFor="handle" className="text-sm font-medium">
            Your name
          </label>
          <Input
            id="handle"
            value={handle}
            onChange={(e) => setHandle(e.target.value.toLowerCase())}
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            className="h-12 text-base"
          />
        </div>
      )}

      {showPad && (
        <>
          <PinPad
            value={pin}
            onChange={setPin}
            onSubmit={submit}
            busy={busy}
            disabled={wait > 0}
            error={wait > 0 ? `Too many tries. Wait ${wait}s.` : error}
            submitLabel="Sign in"
            autoFocus={!typing || !!chosen}
          />
          {roster.length > 1 && (
            <Button
              variant="ghost"
              className="mx-auto mt-3"
              onClick={() => {
                setHandle("");
                setPin("");
                setError(undefined);
                setTyping(false);
              }}
            >
              Not you?
            </Button>
          )}
        </>
      )}
    </div>
  );
}

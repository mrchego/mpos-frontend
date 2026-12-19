// app/pos/pair/page.tsx
//
// A manager creates a one-time code in the back office (POS devices) and reads it out. Entering
// it here makes THIS browser a paired device. Without that, a PIN is useless: the sign-in
// screen refuses to run on an unpaired browser.
"use client";

import { MonitorSmartphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Loading } from "@/components/loading";
import { usePosAuth } from "@/components/pos/pos-auth-provider";
import { useRetryCountdown } from "@/components/pos/use-retry-countdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { gqlFetch } from "@/lib/graphql-client";
import { PAIR_POS_DEVICE_MUTATION, type PosDeviceStatus } from "@/lib/pos/documents";
import { firstPayloadError, toPosError } from "@/lib/pos/errors";
import { isTenantHost, platformUrl } from "@/lib/pos/urls";

const CODE_CHARS = 8;
/** "abcd1234" -> "ABCD-1234": the same grouping the manager sees. */
const format = (raw: string) => {
  const c = raw.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, CODE_CHARS);
  return c.length > 4 ? `${c.slice(0, 4)}-${c.slice(4)}` : c;
};

export default function PairDevicePage() {
  const router = useRouter();
  const { refresh } = usePosAuth();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useRetryCountdown();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!isTenantHost()) router.replace("/pos/find");
    else setReady(true);
  }, [router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || wait > 0 || code.replace("-", "").length < CODE_CHARS) return;
    setBusy(true);
    setError(undefined);
    try {
      const d = await gqlFetch<{
        pairPosDevice: { success: boolean; status: PosDeviceStatus | null; errors?: { message: string; code?: string }[] };
      }>(PAIR_POS_DEVICE_MUTATION, { input: { code } });
      if (d.pairPosDevice.success) {
        await refresh();
        router.replace("/pos/login");
        return;
      }
      setError(firstPayloadError(d.pairPosDevice.errors).message);
    } catch (err) {
      const pe = toPosError(err);
      if (pe.code === "RATE_LIMITED" && pe.retryAfter) setWait(pe.retryAfter);
      setError(pe.message);
    } finally {
      setBusy(false);
    }
  };

  if (!ready) return <Loading />;

  return (
    <div className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4 py-10">
      <MonitorSmartphone className="mb-4 size-10" aria-hidden />
      <h1 className="text-3xl font-semibold tracking-tight">Pair this device</h1>
      <p className="mt-2 text-muted-foreground">
        Ask a manager for a pairing code. In the back office it is under POS devices, and it works once for 10 minutes.
      </p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <Input
          value={code}
          onChange={(e) => setCode(format(e.target.value))}
          inputMode="text"
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Pairing code"
          aria-invalid={!!error}
          placeholder="ABCD-EFGH"
          className="h-16 text-center font-mono text-3xl tracking-widest"
        />
        <p role="alert" className="min-h-5 text-sm text-destructive">
          {wait > 0 ? `Too many tries. Wait ${wait}s.` : error}
        </p>
        <Button type="submit" size="lg" className="h-14 w-full text-lg" disabled={busy || wait > 0 || code.length < CODE_CHARS + 1}>
          {busy ? "Pairing…" : "Pair device"}
        </Button>
      </form>
      <a href={platformUrl("/pos/find")} className="mt-6 text-center text-sm text-muted-foreground underline">
        This isn't my business
      </a>
    </div>
  );
}

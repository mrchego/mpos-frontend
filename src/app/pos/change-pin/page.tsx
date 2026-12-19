// app/pos/change-pin/page.tsx
//
// A manager hands out a temporary PIN. The waiter must replace it with their own before selling.
"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Loading } from "@/components/loading";
import { PinPad } from "@/components/pos/pin-pad";
import { usePosAuth } from "@/components/pos/pos-auth-provider";
import { gqlFetch } from "@/lib/graphql-client";
import { CHANGE_POS_PIN_MUTATION, type PosSession } from "@/lib/pos/documents";
import { firstPayloadError, toPosError } from "@/lib/pos/errors";

type Step = "current" | "new" | "confirm";
const TITLE: Record<Step, string> = {
  current: "Enter your current PIN",
  new: "Choose a new PIN",
  confirm: "Enter the new PIN again",
};

export default function ChangePinPage() {
  const router = useRouter();
  const { session, loading, unpaired, setSession } = usePosAuth();
  const [step, setStep] = useState<Step>("current");
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (unpaired) router.replace("/pos/pair");
    else if (!session) router.replace("/pos/login");
  }, [loading, session, unpaired, router]);

  const restart = (message: string) => {
    setError(message);
    setCurrent("");
    setNext("");
    setPin("");
    setStep("current");
  };

  const advance = async () => {
    setError(undefined);
    if (step === "current") {
      setCurrent(pin);
      setPin("");
      return setStep("new");
    }
    if (step === "new") {
      setNext(pin);
      setPin("");
      return setStep("confirm");
    }
    if (pin !== next) {
      setPin("");
      setNext("");
      setStep("new");
      return setError("The two PINs didn't match. Choose your new PIN again.");
    }
    setBusy(true);
    try {
      const d = await gqlFetch<{
        changePosPin: { success: boolean; session: PosSession | null; errors?: { message: string; code?: string }[] };
      }>(CHANGE_POS_PIN_MUTATION, { input: { currentPin: current, newPin: next } });
      if (d.changePosPin.success && d.changePosPin.session) {
        setSession(d.changePosPin.session);
        return router.replace("/pos/sell");
      }
      restart(firstPayloadError(d.changePosPin.errors).message);
    } catch (e) {
      restart(toPosError(e).message);
    } finally {
      setBusy(false);
    }
  };

  if (loading || !session) return <Loading />;

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-8">
      <header className="mb-4 text-center">
        <h1 className="text-3xl font-semibold tracking-tight">{TITLE[step]}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {step === "new" ? "5 or 6 digits. Not a repeat like 11111 or a run like 12345." : `Signed in as ${session.displayName}`}
        </p>
      </header>
      <PinPad
        key={step}
        value={pin}
        onChange={setPin}
        onSubmit={advance}
        busy={busy}
        error={error}
        submitLabel={step === "confirm" ? "Save PIN" : "Next"}
      />
    </div>
  );
}

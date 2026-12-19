// app/pos/(app)/sell/page.tsx
//
// Placeholder home until orders exist (next build step). It is useful today: on a shared
// terminal the button runs the real PIN-approval flow end to end, so you can test the exact
// call every order and payment action will make.
"use client";

import { useState } from "react";

import { useActingApproval } from "@/components/pos/acting-approval-provider";
import { usePosAuth } from "@/components/pos/pos-auth-provider";
import { Button } from "@/components/ui/button";

export default function SellPage() {
  const { session, can } = usePosAuth();
  const { requestApproval } = useActingApproval();
  const [who, setWho] = useState<string | null>(null);
  if (!session) return null;

  return (
    <div className="mx-auto max-w-xl space-y-6 py-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Ready to sell</h1>
        <p className="mt-1 text-muted-foreground">
          {session.displayName} at {session.branchName}. Tabs, orders and the kitchen screen arrive in the next step.
        </p>
      </div>

      {session.mode === "station" && can("pos.act_for_waiters") ? (
        <div className="space-y-3 rounded-2xl border p-4">
          <p className="text-sm text-muted-foreground">
            This is a shared terminal: every order is recorded under the PIN of the waiter who placed it. Try it:
          </p>
          <Button size="lg" className="h-14 w-full text-base" onClick={async () => setWho((await requestApproval({ fresh: true }))?.waiterName ?? null)}>
            Post as a waiter
          </Button>
          {who && (
            <p role="status" className="text-sm">
              Approved: this action would be recorded for <strong>{who}</strong>.
            </p>
          )}
        </div>
      ) : (
        <p className="rounded-2xl border p-4 text-sm text-muted-foreground">
          This is your own phone: everything you do is recorded under your name.
        </p>
      )}
    </div>
  );
}

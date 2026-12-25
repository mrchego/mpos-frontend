// app/pos/(app)/shift/page.tsx
"use client";

import { useState } from "react";
import { toast } from "react-toastify";

import { useLive, useSalesAction } from "@/components/pos/use-sales";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CLOSE_SHIFT, METHODS, OPEN_SHIFT, SHIFT_QUERY, type Shift } from "@/lib/pos/sales";

export default function ShiftPage() {
  const { data, error, refresh } = useLive<{ posShift: Shift | null }>(SHIFT_QUERY);
  if (error) return <p role="alert" className="text-sm text-destructive">{error}</p>;
  if (!data) return <p className="py-8 text-center text-muted-foreground">Loading…</p>;
  // The key resets the inputs when we switch between opening and closing.
  return <ShiftForm key={data.posShift?.id ?? "closed"} shift={data.posShift} done={refresh} />;
}

function ShiftForm({ shift, done }: { shift: Shift | null; done: () => void }) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const [confirming, setConfirming] = useState(false);
  const { run, busy } = useSalesAction();
  const amounts = METHODS.map((m) => ({ method: m.value, amount: values[m.value] || "0" }));
  // Closing must be a real count: every box filled, even with 0.
  const complete = !shift || METHODS.every((m) => values[m.value]?.length);

  const submit = async () => {
    const ok = shift
      ? await run(CLOSE_SHIFT, "posCloseShift", { shiftId: shift.id, counted: amounts, note })
      : await run(OPEN_SHIFT, "posOpenShift", { amounts });
    if (!ok) return setConfirming(false);
    toast.success(shift ? "Shift closed." : "Shift started.");
    done();
  };

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">{shift ? `Close shift ${shift.number}` : "Start a shift"}</h1>
        <p className="text-sm text-muted-foreground">
          {shift
            ? `Opened by ${shift.openedBy}, ${new Date(shift.openedAt).toLocaleString()}. Count what you have now.`
            : "Enter what is in the till for each payment method."}
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {METHODS.map((m) => (
          <label key={m.value} className="space-y-1 text-sm font-medium">
            {m.label}
            <Input type="number" inputMode="decimal" min="0" className="h-12" placeholder="0" value={values[m.value] ?? ""} onChange={(e) => { setConfirming(false); setValues((v) => ({ ...v, [m.value]: e.target.value })); }} />
          </label>
        ))}
      </div>
      {shift && <Input className="h-12" placeholder="Note (optional)" aria-label="Note" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />}
      {confirming && <p role="status" className="text-sm">A closed shift can’t be edited. Check your figures, then close it.</p>}
      <Button size="lg" className="h-14 w-full text-base" disabled={busy || !complete} onClick={() => (shift && !confirming ? setConfirming(true) : submit())}>
        {!shift ? "Start shift" : confirming ? "Yes, close shift" : "Close shift"}
      </Button>
    </div>
  );
}

// app/pos/(app)/tabs/page.tsx
"use client";

import Link from "next/link";
import { useState } from "react";
import { X } from "lucide-react";

import { PaymentDialog } from "@/components/pos/payment-dialog";
import { usePosAuth } from "@/components/pos/pos-auth-provider";
import { useLive, useMenu, useSalesAction } from "@/components/pos/use-sales";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { POS_PERMISSIONS } from "@/lib/pos/config";
import { CANCEL_LINE, ORDERS_QUERY, orderTitle, type Order, type OrderLine } from "@/lib/pos/sales";

export default function TabsPage() {
  const { session, can } = usePosAuth();
  const [status, setStatus] = useState<"open" | "paid">("open");
  const { data, error, refresh } = useLive<{ posOrders: Order[] }>(ORDERS_QUERY, { status }, 15_000);
  const { menu, money } = useMenu();
  const [paying, setPaying] = useState<Order | null>(null);
  const [cancelling, setCancelling] = useState<OrderLine | null>(null);
  // On a shared terminal the server checks the permission of the waiter whose PIN is entered.
  const mayPay = session?.mode === "station" || can(POS_PERMISSIONS.takePayment);
  const orders = data?.posOrders;

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {(["open", "paid"] as const).map((s) => (
          <Button key={s} variant={status === s ? "default" : "outline"} aria-pressed={status === s} className="h-11 flex-1 sm:flex-none sm:px-8" onClick={() => setStatus(s)}>
            {s === "open" ? "Open tabs" : "Paid"}
          </Button>
        ))}
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {!orders && !error && <p className="py-8 text-center text-muted-foreground">Loading…</p>}
      {orders?.length === 0 && (
        <p className="py-8 text-center text-muted-foreground">
          {status === "open" ? <>No open tabs. <Link href="/pos/sell" className="underline">Take an order</Link></> : "Nothing paid yet."}
        </p>
      )}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {orders?.map((o) => (
          <article key={o.id} className="flex flex-col gap-3 rounded-xl border p-4">
            <header className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="truncate text-lg font-semibold">{orderTitle(o)}</h2>
                <p className="text-sm text-muted-foreground">{o.waiter}</p>
              </div>
              <p className="text-lg font-semibold tabular-nums">{money(o.total)}</p>
            </header>
            <ul className="flex-1 divide-y">
              {o.lines.map((l) => (
                <li key={l.id} className="flex items-center gap-2 py-1.5 text-sm">
                  <span className={l.status === "cancelled" ? "flex-1 line-through opacity-60" : "flex-1"}>
                    {l.quantity} × {l.name}
                  </span>
                  <Badge variant="secondary">{l.status}</Badge>
                  {status === "open" && l.status !== "cancelled" && (
                    <Button variant="ghost" size="icon" aria-label={`Cancel ${l.name}`} onClick={() => setCancelling(l)}>
                      <X className="size-4" />
                    </Button>
                  )}
                </li>
              ))}
            </ul>
            {Number(o.paid) > 0 && o.status === "open" && <p className="text-sm">Paid so far: {money(o.paid)}</p>}
            {status === "open" && (
              <div className="flex gap-2">
                <Button variant="outline" className="h-12 flex-1" nativeButton={false} render={<Link href={`/pos/sell?order=${o.id}`} />}>Add items</Button>
                {mayPay && <Button className="h-12 flex-1" disabled={!menu} onClick={() => setPaying(o)}>Take payment</Button>}
              </div>
            )}
          </article>
        ))}
      </div>
      {paying && menu && (
        <PaymentDialog order={paying} decimals={menu.decimals} money={money} onClose={() => { setPaying(null); void refresh(); }} onPaid={() => { setPaying(null); void refresh(); }} />
      )}
      {cancelling && <CancelDialog line={cancelling} onClose={() => { setCancelling(null); void refresh(); }} />}
    </div>
  );
}

function CancelDialog({ line, onClose }: { line: OrderLine; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const { run, busy } = useSalesAction();
  const submit = async () => {
    const done = await run(CANCEL_LINE, "posCancelOrderLine", { input: { lineId: line.id, reason } }, { signed: true });
    if (done) onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>Cancel {line.quantity} × {line.name}?</DialogTitle></DialogHeader>
        {line.status !== "new" && (
          <p className="text-sm">The kitchen has started this, so its ingredients will be recorded as wastage.</p>
        )}
        <Input className="h-12" placeholder="Reason" aria-label="Reason" value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} />
        <Button variant="destructive" className="h-12" disabled={busy || reason.trim().length < 3} onClick={submit}>
          Cancel item
        </Button>
      </DialogContent>
    </Dialog>
  );
}

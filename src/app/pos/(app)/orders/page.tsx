// app/pos/(app)/orders/page.tsx
"use client";

import { useLive, useSalesAction } from "@/components/pos/use-sales";
import { usePosAuth } from "@/components/pos/pos-auth-provider";
import { Button } from "@/components/ui/button";
import { ADVANCE_ORDER, KITCHEN_QUERY, orderTitle, type Order } from "@/lib/pos/sales";

export default function MyOrdersPage() {
  const { session } = usePosAuth();
  const { data, error, refresh } = useLive<{ posKitchenOrders: Order[] }>(KITCHEN_QUERY, undefined, 10_000);
  const { run, busy } = useSalesAction();
  const orders = data?.posKitchenOrders.filter((o) => session?.mode === "station" || o.mine);
  // Ready food first: it is the thing going cold.
  const sorted = orders && [...orders].sort((a, b) => Number(isReady(b)) - Number(isReady(a)));

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">My orders</h1>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {!orders && !error && <p className="py-8 text-center text-muted-foreground">Loading…</p>}
      {orders?.length === 0 && <p className="py-8 text-center text-muted-foreground">Nothing is waiting.</p>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {sorted?.map((o) => (
          <article key={o.id} className={`space-y-3 rounded-xl border p-4 ${isReady(o) ? "border-primary border-2" : ""}`}>
            <h2 className="text-lg font-semibold">{orderTitle(o)}</h2>
            <ul className="space-y-1 text-sm">
              {o.lines.filter((l) => l.status !== "cancelled" && l.status !== "served").map((l) => (
                <li key={l.id} className="flex justify-between gap-2">
                  <span>{l.quantity} × {l.name}</span>
                  <span className="text-muted-foreground">{l.status}</span>
                </li>
              ))}
            </ul>
            {isReady(o) && (
              <Button className="h-12 w-full" disabled={busy} onClick={async () => { await run(ADVANCE_ORDER, "posAdvanceOrder", { orderId: o.id, fromStatus: "ready" }); void refresh(); }}>
                Served
              </Button>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}

function isReady(o: Order) {
  return o.lines.some((l) => l.status === "ready");
}

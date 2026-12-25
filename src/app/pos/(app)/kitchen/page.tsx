// app/pos/(app)/kitchen/page.tsx
"use client";

import { useLive, useSalesAction } from "@/components/pos/use-sales";
import { Button } from "@/components/ui/button";
import { ADVANCE_ORDER, KITCHEN_QUERY, orderTitle, type Order } from "@/lib/pos/sales";

const COLUMNS = [
  { status: "new", title: "To cook", action: "Start cooking" },
  { status: "preparing", title: "Cooking", action: "Ready" },
  { status: "ready", title: "Waiting for pickup", action: null },
] as const;

export default function KitchenPage() {
  const { data, error, refresh } = useLive<{ posKitchenOrders: Order[] }>(KITCHEN_QUERY, undefined, 8_000);
  const { run, busy } = useSalesAction();
  const orders = data?.posKitchenOrders ?? [];

  return (
    <div className="space-y-3">
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="grid gap-4 md:grid-cols-3">
        {COLUMNS.map((c) => {
          const tickets = orders
            .map((o) => ({ order: o, lines: o.lines.filter((l) => l.status === c.status) }))
            .filter((t) => t.lines.length);
          return (
            <section key={c.status} className="space-y-3">
              <h2 className="text-lg font-semibold">{c.title} ({tickets.length})</h2>
              {tickets.map(({ order, lines }) => (
                <article key={order.id} className="space-y-3 rounded-xl border p-4">
                  <header className="flex justify-between gap-2">
                    <h3 className="text-xl font-semibold">{orderTitle(order)}</h3>
                    <time className="text-sm text-muted-foreground">
                      {new Date(order.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </time>
                  </header>
                  <p className="text-sm text-muted-foreground">{order.kind.replace("_", " ")}, {order.waiter}</p>
                  <ul className="space-y-1 text-lg">
                    {lines.map((l) => (
                      <li key={l.id}>
                        {l.quantity} × {l.name}
                        {l.note && <span className="block text-sm text-muted-foreground">{l.note}</span>}
                      </li>
                    ))}
                  </ul>
                  {c.action && (
                    <Button className="h-12 w-full" disabled={busy} onClick={async () => { await run(ADVANCE_ORDER, "posAdvanceOrder", { orderId: order.id, fromStatus: c.status }); void refresh(); }}>
                      {c.action}
                    </Button>
                  )}
                </article>
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}

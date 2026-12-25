// app/dashboard/sales/page.tsx
"use client";

import { useState } from "react";

import { useAuth } from "@/components/auth-provider";
import { RequireAuth } from "@/components/require-auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLive } from "@/components/pos/use-sales";
import { METHODS, SALES_ORDERS_QUERY, SALES_SHIFTS_QUERY, orderTitle, type Order, type Shift } from "@/lib/pos/sales";
import { useCompanyMoney } from "@/lib/use-company-money";

const PAGE = 50;

export default function SalesPage() {
  return (
    <RequireAuth>
      <Sales />
    </RequireAuth>
  );
}

function Sales() {
  const { hasPermission } = useAuth();
  if (!hasPermission("sales.view_sales")) return <p className="p-4">You don’t have permission to view sales.</p>;
  return (
    <div className="space-y-4 p-4">
      <h1 className="text-2xl font-semibold">Sales</h1>
      <Tabs defaultValue="orders">
        <TabsList>
          <TabsTrigger value="orders">Orders</TabsTrigger>
          <TabsTrigger value="shifts">Shifts</TabsTrigger>
        </TabsList>
        <TabsContent value="orders"><Orders /></TabsContent>
        <TabsContent value="shifts"><Shifts /></TabsContent>
      </Tabs>
    </div>
  );
}

function Orders() {
  const [offset, setOffset] = useState(0);
  const { data, error } = useLive<{ salesOrders: Order[] }>(SALES_ORDERS_QUERY, { offset });
  const { formatMoney } = useCompanyMoney();
  if (error) return <p role="alert" className="text-destructive">{error}</p>;
  if (!data) return <p className="text-muted-foreground">Loading…</p>;
  const rows = data.salesOrders;

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left">
              <th className="p-3">Order</th>
              <th className="hidden p-3 md:table-cell">Time</th>
              <th className="hidden p-3 sm:table-cell">Waiter</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Total</th>
              <th className="hidden p-3 text-right sm:table-cell">Paid</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id} className="border-b last:border-0">
                <td className="p-3">{orderTitle(o)}</td>
                <td className="hidden p-3 md:table-cell">{new Date(o.createdAt).toLocaleString()}</td>
                <td className="hidden p-3 sm:table-cell">{o.waiter}</td>
                <td className="p-3"><Badge variant="secondary">{o.status}</Badge></td>
                <td className="p-3 text-right tabular-nums">{formatMoney(o.total)}</td>
                <td className="hidden p-3 text-right tabular-nums sm:table-cell">{formatMoney(o.paid)}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">No orders yet.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" disabled={!offset} onClick={() => setOffset(offset - PAGE)}>Newer</Button>
        <Button variant="outline" disabled={rows.length < PAGE} onClick={() => setOffset(offset + PAGE)}>Older</Button>
      </div>
    </div>
  );
}

function Shifts() {
  const { data, error } = useLive<{ salesShifts: Shift[] }>(SALES_SHIFTS_QUERY);
  const { formatMoney } = useCompanyMoney();
  if (error) return <p role="alert" className="text-destructive">{error}</p>;
  if (!data) return <p className="text-muted-foreground">Loading…</p>;
  if (!data.salesShifts.length) return <p className="text-muted-foreground">No shifts yet.</p>;

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {data.salesShifts.map((s) => (
        <article key={s.id} className="space-y-3 rounded-xl border p-4">
          <header>
            <h2 className="font-semibold">Shift {s.number} {s.closedAt ? "" : "(open)"}</h2>
            <p className="text-sm text-muted-foreground">
              {s.openedBy}, {new Date(s.openedAt).toLocaleString()}
              {s.closedAt && ` to ${new Date(s.closedAt).toLocaleString()}, closed by ${s.closedBy}`}
            </p>
          </header>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-right">
                  <th className="py-1 text-left">Method</th><th>Opening</th><th>Expected</th><th>Counted</th><th>Difference</th>
                </tr>
              </thead>
              <tbody>
                {s.amounts.map((a) => {
                  const diff = a.counted === null || a.expected === null ? null : Number(a.counted) - Number(a.expected);
                  return (
                    <tr key={a.method} className="text-right tabular-nums">
                      <td className="py-1 text-left">{METHODS.find((m) => m.value === a.method)?.label}</td>
                      <td>{formatMoney(a.opening)}</td>
                      <td>{formatMoney(a.expected)}</td>
                      <td>{formatMoney(a.counted)}</td>
                      <td className={diff ? "font-semibold text-destructive" : ""}>{formatMoney(diff)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {s.note && <p className="text-sm">{s.note}</p>}
        </article>
      ))}
    </div>
  );
}

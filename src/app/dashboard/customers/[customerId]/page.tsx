"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { RequireAuth } from "@/components/require-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { gqlFetch } from "@/lib/graphql-client";
import { useCompanyMoney } from "@/lib/use-company-money";
import { useCompanyTime } from "@/lib/use-company-time";
import { CustomerDialog } from "../customer-dialog";
import { ACTIONS, EntryDialog, type Action } from "../entry-dialog";
import { SET_ACTIVE } from "../mutation";
import { CUSTOMER_DETAIL } from "../query";
import { runMutation } from "../run-mutation";
import type { Customer, Statement, WalletEntry } from "../types";

type Detail = { customer: Customer | null; customerStatement: Statement; customerWalletEntries: WalletEntry[] };

export default function CustomerPage() {
  return <RequireAuth><CustomerDetail /></RequireAuth>;
}

function CustomerDetail() {
  const { customerId } = useParams<{ customerId: string }>();
  const { hasPermission } = useAuth();
  const { formatMoney } = useCompanyMoney();
  const { formatDate } = useCompanyTime();
  const [data, setData] = useState<Detail | null>(null);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [action, setAction] = useState<Action | null>(null);
  const canView = hasPermission("customers.view_customer");

  const load = useCallback(async () => {
    try {
      setData(await gqlFetch<Detail>(CUSTOMER_DETAIL,
        { id: customerId, start: start || null, end: end || null }, { fetchPolicy: "network-only" }));
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, [customerId, start, end]);
  useEffect(() => { if (canView) void load(); }, [canView, load]);

  if (!canView) return <p className="p-4">You don’t have permission to view customers.</p>;
  if (!data) return <p className="p-4">{error || "Loading customer…"}</p>;
  const c = data.customer;
  if (!c) return <p className="p-4">That customer was not found.</p>;
  const statement = data.customerStatement;
  // Noon UTC keeps a date-only value on the same day in the company's time zone.
  const day = (value: string) => formatDate(`${value}T12:00:00Z`);

  async function toggleActive() {
    const message = await runMutation(SET_ACTIVE, { customerId, isActive: !c!.isActive }, "Customer updated");
    if (message) return setError(message);
    await load();
  }

  const ageing = [
    ["Not yet due", statement.ageing.current], ["1–30 days late", statement.ageing.days1To30],
    ["31–60", statement.ageing.days31To60], ["61–90", statement.ageing.days61To90],
    ["Over 90", statement.ageing.daysOver90],
  ];

  return (
    <div className="space-y-5 p-4">
      <Link href="/dashboard/customers" className="text-sm underline">Back to customers</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="break-words text-2xl font-semibold">{c.name}</h1>
          <p className="text-muted-foreground">{[c.phone, c.email, c.address].filter(Boolean).join(", ")}</p>
          <p className="tabular-nums">
            Owes {formatMoney(c.balance)} of a {formatMoney(c.creditLimit)} limit. Wallet {formatMoney(c.walletBalance)}.
          </p>
        </div>
        {hasPermission("customers.manage_customer") && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setEditing(true)}>Edit</Button>
            <Button variant="outline" onClick={toggleActive}>{c.isActive ? "Switch off" : "Switch on"}</Button>
          </div>
        )}
      </div>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {(Object.keys(ACTIONS) as Action[]).filter((key) => hasPermission(ACTIONS[key].permission)).map((key) => (
          <Button key={key} variant={key === "repay" ? "default" : "secondary"} onClick={() => setAction(key)}>
            {ACTIONS[key].title}
          </Button>
        ))}
      </div>

      <section className="space-y-2">
        <h2 className="font-semibold">Overdue as of today</h2>
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {ageing.map(([label, value]) => (
            <div key={label} className="rounded-lg border p-2">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="tabular-nums">{formatMoney(value)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="space-y-2">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-semibold">Statement</h2>
          <div className="flex gap-2">
            <Input type="date" aria-label="From date" value={start} onChange={(e) => setStart(e.target.value)} />
            <Input type="date" aria-label="To date" value={end} onChange={(e) => setEnd(e.target.value)} />
          </div>
        </div>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[36rem] text-sm">
            <thead className="bg-muted/50 text-left">
              <tr><th className="p-2">Date</th><th>Note</th><th>Due</th>
                <th className="text-right">Amount</th><th className="p-2 text-right">Balance</th></tr>
            </thead>
            <tbody className="divide-y tabular-nums">
              <tr><td className="p-2" colSpan={4}>Balance brought forward</td>
                <td className="p-2 text-right">{formatMoney(statement.opening)}</td></tr>
              {statement.rows.map((row) => (
                <tr key={row.id}>
                  <td className="p-2">{day(row.date)}</td><td>{row.note}</td>
                  <td>{row.dueDate ? day(row.dueDate) : ""}</td>
                  <td className="text-right">{formatMoney(row.amount)}</td>
                  <td className="p-2 text-right">{formatMoney(row.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold">Wallet history</h2>
        {data.customerWalletEntries.length === 0 ? <p className="text-sm text-muted-foreground">No deposits yet.</p> : (
          <ul className="divide-y rounded-lg border text-sm">
            {data.customerWalletEntries.map((w) => (
              <li key={w.id} className="flex justify-between gap-3 p-2">
                <span className="min-w-0 break-words">{formatDate(w.createdAt)}, {w.note}</span>
                <span className="tabular-nums">{formatMoney(w.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {editing && <CustomerDialog customer={c} onClose={() => setEditing(false)} onSaved={load} />}
      {action && <EntryDialog action={action} customerId={c.id} onClose={() => setAction(null)} onSaved={load} />}
    </div>
  );
}

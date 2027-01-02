"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { RequireAuth } from "@/components/require-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { gqlFetch } from "@/lib/graphql-client";
import { useCompanyMoney } from "@/lib/use-company-money";
import { InvoiceForm } from "./invoice-form";
import { INVOICE_STATS_QUERY, INVOICES_QUERY } from "./query";
import { SELECT, STATUS_LABEL, type InvoiceRow, type InvoiceStats } from "./type";

export default function InvoicesPage() {
  return (
    <RequireAuth>
      <InvoicesContent />
    </RequireAuth>
  );
}

function InvoicesContent() {
  const router = useRouter();
  const { hasPermission } = useAuth();
  const { formatMoney } = useCompanyMoney();
  const canView = hasPermission("invoicing.view_invoice");
  const canAdd = hasPermission("invoicing.add_invoice");
  const [rows, setRows] = useState<InvoiceRow[]>([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState<InvoiceStats | null>(null);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    if (!canView) return;
    gqlFetch<{ salesInvoicePage: { totalCount: number; items: InvoiceRow[] } }>(
      INVOICES_QUERY, { status, search, offset })
      .then((d) => {
        setRows(d.salesInvoicePage.items);
        setTotal(d.salesInvoicePage.totalCount);
        setError("");
      })
      .catch((e: Error) => setError(e.message));
    gqlFetch<{ salesInvoiceStats: InvoiceStats }>(INVOICE_STATS_QUERY)
      .then((d) => setStats(d.salesInvoiceStats))
      .catch(() => setStats(null));
  }, [canView, status, search, offset]);

  useEffect(load, [load]);

  if (!canView && !canAdd) {
    return <p className="p-8 text-sm text-muted-foreground">You don&apos;t have permission to view invoices.</p>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Invoices</h1>
      {stats && (
        <dl className="grid gap-3 rounded-lg border p-4 text-sm sm:grid-cols-3">
          <div><dt className="text-muted-foreground">Billed this month</dt>
            <dd className="text-lg font-medium tabular-nums">{formatMoney(stats.billedThisMonth)}</dd></div>
          <div><dt className="text-muted-foreground">Credited this month</dt>
            <dd className="text-lg font-medium tabular-nums">{formatMoney(stats.creditedThisMonth)}</dd></div>
          <div><dt className="text-muted-foreground">Drafts waiting</dt>
            <dd className="text-lg font-medium tabular-nums">{stats.drafts}</dd></div>
        </dl>
      )}
      {canAdd && (
        <InvoiceForm onSaved={(id) => (canView ? router.push(`/dashboard/invoices/${id}`) : undefined)} />
      )}
      {canView && (
        <section className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-[1fr_10rem]">
            <Input aria-label="Search invoices" placeholder="Customer, phone or invoice number" value={search}
              onChange={(e) => { setSearch(e.target.value); setOffset(0); }} />
            <select aria-label="Status" className={SELECT} value={status}
              onChange={(e) => { setStatus(e.target.value); setOffset(0); }}>
              <option value="">All statuses</option>
              {Object.entries(STATUS_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {!error && rows.length === 0 && (
            <p className="text-sm text-muted-foreground">No invoices match for this branch.</p>
          )}
          <ul className="divide-y rounded-lg border empty:hidden">
            {rows.map((i) => (
              <li key={i.id}>
                <Link href={`/dashboard/invoices/${i.id}`}
                  className="grid grid-cols-[1fr_auto] gap-x-3 p-3 text-sm hover:bg-muted">
                  <span className="truncate font-medium">{i.customerName}</span>
                  <span className="text-right tabular-nums">{formatMoney(i.total)}</span>
                  <span className="text-muted-foreground">
                    {i.number}, {STATUS_LABEL[i.status].toLowerCase()}{i.dueDate ? `, due ${i.dueDate}` : ""}
                  </span>
                  {Number(i.credited) > 0 && (
                    <span className="text-right text-muted-foreground">{formatMoney(i.credited)} credited</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <Button variant="outline" disabled={offset === 0} onClick={() => setOffset(offset - 20)}>Newer</Button>
            <Button variant="outline" disabled={offset + 20 >= total} onClick={() => setOffset(offset + 20)}>Older</Button>
          </div>
        </section>
      )}
    </div>
  );
}

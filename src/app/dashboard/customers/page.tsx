"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { type PaginationState } from "@tanstack/react-table";
import { useAuth } from "@/components/auth-provider";
import { RequireAuth } from "@/components/require-auth";
import { ServerPagination } from "@/components/server-pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { gqlFetch } from "@/lib/graphql-client";
import { useCompanyMoney } from "@/lib/use-company-money";
import { useDebouncedValue } from "../inventory/use-debounced-value";
import { CustomerDialog } from "./customer-dialog";
import { CUSTOMER_PAGE, SUMMARY } from "./query";
import type { Customer, Summary } from "./types";

export default function CustomersPage() {
  return <RequireAuth><Customers /></RequireAuth>;
}

function Customers() {
  const { hasPermission } = useAuth();
  const { formatMoney } = useCompanyMoney();
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput);
  const [owingOnly, setOwingOnly] = useState(false);
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 20 });
  const [data, setData] = useState<{ items: Customer[]; totalCount: number } | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const canView = hasPermission("customers.view_customer");

  const load = useCallback(async () => {
    try {
      const options = { fetchPolicy: "network-only" } as const;
      const [page, totals] = await Promise.all([
        gqlFetch<{ customerPage: { items: Customer[]; totalCount: number } }>(CUSTOMER_PAGE, {
          search, owingOnly, limit: pagination.pageSize, offset: pagination.pageIndex * pagination.pageSize,
        }, options),
        gqlFetch<{ receivablesSummary: Summary }>(SUMMARY, {}, options),
      ]);
      setData(page.customerPage);
      setSummary(totals.receivablesSummary);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, [search, owingOnly, pagination]);
  useEffect(() => { if (canView) void load(); }, [canView, load]);

  if (!canView) return <p className="p-4">You don’t have permission to view customers.</p>;
  const reset = () => setPagination((p) => ({ ...p, pageIndex: 0 }));

  return (
    <div className="space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Customers</h1>
        {hasPermission("customers.manage_customer") && <Button onClick={() => setAdding(true)}>Add customer</Button>}
      </div>

      {summary && (
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border lg:grid-cols-4">
          {[
            ["Owed to you", formatMoney(summary.totalOwed)],
            ["Overdue", formatMoney(summary.overdue)],
            ["Customers owing", summary.debtors],
            ["Held in wallets", formatMoney(summary.walletHeld)],
          ].map(([label, value]) => (
            <div key={label} className="bg-background p-3">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-lg font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Input className="sm:max-w-xs" placeholder="Search name or phone" aria-label="Search customers"
          value={searchInput} onChange={(e) => { setSearchInput(e.target.value); reset(); }} />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={owingOnly} onChange={(e) => { setOwingOnly(e.target.checked); reset(); }} />
          Only customers who owe
        </label>
      </div>

      {error && <p role="alert" className="text-destructive">{error}</p>}
      {!data ? (
        !error && <p>Loading customers…</p>
      ) : data.items.length === 0 ? (
        <p className="rounded-lg border p-6 text-center text-muted-foreground">No customers match. Add one to start.</p>
      ) : (
        <ul className="divide-y rounded-lg border">
          {data.items.map((c) => (
            <li key={c.id}>
              <Link href={`/dashboard/customers/${c.id}`}
                className="grid gap-1 p-3 hover:bg-muted/50 sm:grid-cols-[1fr_auto_auto] sm:items-center sm:gap-6">
                <span className="min-w-0">
                  <span className="block truncate font-medium">
                    {c.name} {!c.isActive && <Badge variant="outline">Switched off</Badge>}
                  </span>
                  <span className="text-sm text-muted-foreground">{c.phone}</span>
                </span>
                <span className="text-sm tabular-nums sm:text-right">Owes {formatMoney(c.balance)}</span>
                <span className="text-sm tabular-nums text-muted-foreground sm:text-right">
                  Wallet {formatMoney(c.walletBalance)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {data && <ServerPagination pagination={pagination} totalCount={data.totalCount} onPaginationChange={setPagination} />}
      {adding && <CustomerDialog onClose={() => setAdding(false)} onSaved={load} />}
    </div>
  );
}

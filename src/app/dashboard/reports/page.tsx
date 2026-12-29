"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { RequireAuth } from "@/components/require-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { gqlFetch } from "@/lib/graphql-client";
import { SALES_REPORT, STOCK_REPORT } from "./query";
import { SalesTab } from "./sales-tab";
import { StockTab } from "./stock-tab";
import type { DateRange, SalesReport, StockReport } from "./types";

const PRESETS = [
  ["TODAY", "Today"], ["YESTERDAY", "Yesterday"], ["LAST_7_DAYS", "7 days"],
  ["LAST_30_DAYS", "30 days"], ["THIS_MONTH", "This month"], ["LAST_MONTH", "Last month"],
];

type Result =
  | { tab: "sales"; data: SalesReport }
  | { tab: "stock"; data: StockReport };

export default function ReportsPage() {
  return <RequireAuth><Reports /></RequireAuth>;
}

function Reports() {
  const { hasPermission } = useAuth();
  const canSales = hasPermission("reports.view_sales_report");
  const canStock = hasPermission("reports.view_stock_report");
  const [chosen, setChosen] = useState<"sales" | "stock">("sales");
  const tab = chosen === "sales" && canSales ? "sales" : canStock ? "stock" : "sales";
  const [range, setRange] = useState<DateRange>({ preset: "LAST_7_DAYS" });
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!canSales && !canStock) return;
    let current = true; // a slow old request must not overwrite a newer one
    setResult(null);
    setError("");
    const options = { fetchPolicy: "network-only" } as const;
    const load: Promise<Result> = tab === "sales"
      ? gqlFetch<{ salesReport: SalesReport }>(SALES_REPORT, { dateRange: range }, options)
          .then((r) => ({ tab, data: r.salesReport }))
      : gqlFetch<{ stockReport: StockReport }>(STOCK_REPORT, { dateRange: range }, options)
          .then((r) => ({ tab, data: r.stockReport }));
    load.then((r) => current && setResult(r))
      .catch((e) => current && setError((e as Error).message));
    return () => { current = false; };
  }, [tab, range, canSales, canStock]);

  if (!canSales && !canStock) return <p className="p-4">You don’t have permission to view reports.</p>;

  return (
    <div className="space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Reports</h1>
        {canSales && canStock && (
          <div className="flex gap-1">
            {(["sales", "stock"] as const).map((t) => (
              <Button key={t} variant={tab === t ? "default" : "outline"} onClick={() => setChosen(t)}>
                {t === "sales" ? "Sales" : "Stock"}
              </Button>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {PRESETS.map(([preset, label]) => (
          <Button key={preset} size="sm"
            variant={"preset" in range && range.preset === preset ? "default" : "outline"}
            onClick={() => setRange({ preset })}>
            {label}
          </Button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
        <Input type="date" aria-label="From date" value={from} max={to || undefined}
          onChange={(e) => setFrom(e.target.value)} className="sm:w-44" />
        <Input type="date" aria-label="To date" value={to} min={from || undefined}
          onChange={(e) => setTo(e.target.value)} className="sm:w-44" />
        <Button variant="outline" className="col-span-2" disabled={!from || !to}
          onClick={() => setRange({ dateFrom: from, dateTo: to })}>
          Apply dates
        </Button>
      </div>

      {error && <p role="alert" className="text-destructive">{error}</p>}
      {!result && !error && <p>Loading report…</p>}
      {result?.tab === "sales" && tab === "sales" && <SalesTab report={result.data} />}
      {result?.tab === "stock" && tab === "stock" && <StockTab report={result.data} />}
    </div>
  );
}

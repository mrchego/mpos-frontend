"use client";

import { Bar, BarChart, CartesianGrid, XAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { chartColor } from "@/lib/chart-theme";
import { useCompanyMoney } from "@/lib/use-company-money";
import { exportCsv } from "./export-csv";
import { ReportTable, Stats } from "./report-table";
import type { SalesReport, SalesRow } from "./types";

const config = { revenue: { label: "Sales", color: chartColor(0) } } satisfies ChartConfig;
const words = (value: string) => value.replace(/_/g, " ");

export function SalesTab({ report }: { report: SalesReport }) {
  const { formatMoney } = useCompanyMoney();
  const { totals } = report;
  const margins = totals.grossProfit !== null; // the server decides
  const average = totals.orders ? Number(totals.revenue) / totals.orders : 0;

  function table(title: string, first: string, rows: SalesRow[]) {
    const head = [first, "Qty", "Orders", "Sales", ...(margins ? ["Cost", "Profit"] : [])];
    const cells = (r: SalesRow) => [r.quantity, r.orders];
    return (
      <ReportTable
        title={title}
        head={head}
        rows={rows.map((r) => [
          words(r.label), ...cells(r), formatMoney(r.revenue),
          ...(margins ? [formatMoney(r.cogs!), formatMoney(r.grossProfit!)] : []),
        ])}
        action={
          <Button variant="outline" size="sm" disabled={!rows.length}
            onClick={() => exportCsv(`${title}.csv`, [head, ...rows.map((r) => [
              words(r.label), ...cells(r), r.revenue, ...(margins ? [r.cogs!, r.grossProfit!] : []),
            ])])}>
            CSV
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <Stats items={[
        ["Sales", formatMoney(totals.revenue)],
        ["Paid orders", totals.orders],
        ["Average bill", formatMoney(average.toFixed(2))],
        margins ? ["Gross profit", formatMoney(totals.grossProfit!)] : ["Items sold", totals.quantity],
      ]} />

      {report.byDay.length > 0 && (
        <ChartContainer config={config} className="aspect-auto h-[220px] w-full">
          <BarChart data={report.byDay.map((r) => ({ day: r.label.slice(5), revenue: Number(r.revenue) }))}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="day" tickLine={false} axisLine={false} minTickGap={16} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="revenue" fill="var(--color-revenue)" radius={4} />
          </BarChart>
        </ChartContainer>
      )}

      <div className="grid gap-4 xl:grid-cols-2">
        {table("Best sellers", "Product", report.byProduct)}
        {table("By staff", "Served by", report.byStaff)}
        {table("By day", "Date", report.byDay)}
        {table("By hour", "Hour", report.byHour)}
        {table("By order type", "Type", report.byKind)}
        <ReportTable title="Money received" head={["Method", "Amount"]}
          rows={report.payments.map((p) => [p.method, formatMoney(p.total)])} />
      </div>
      <p className="text-sm text-muted-foreground">
        Sales count paid orders by the day they were opened. Money received counts payments by the day
        they were taken, including part payments, so the two can differ.
      </p>
    </div>
  );
}

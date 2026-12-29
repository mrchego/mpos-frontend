"use client";

import { formatQuantity } from "@/lib/quantity";
import { useCompanyMoney } from "@/lib/use-company-money";
import { ReportTable, Stats } from "./report-table";
import type { StockReport } from "./types";

export function StockTab({ report }: { report: StockReport }) {
  const { formatMoney } = useCompanyMoney();
  const value = (type: string) =>
    formatMoney(report.byType.find((r) => r.movementType === type)?.value ?? "0");

  return (
    <div className="space-y-4">
      <Stats items={[
        ["Stock value now", formatMoney(report.valueOnHand)],
        ["Bought", value("purchase")],
        ["Used", value("usage")],
        ["Wasted", value("wastage")],
      ]} />
      <div className="grid gap-4 xl:grid-cols-2">
        <ReportTable title="Most used (by cost)" head={["Material", "Quantity", "Cost"]}
          rows={report.topUsed.map((m) => [m.name, formatQuantity(m.quantity, m.unit), formatMoney(m.value)])} />
        <ReportTable title="Low stock now" head={["Material", "On hand", "Reorder at"]}
          rows={report.lowStock.map((m) => [
            m.name, formatQuantity(m.onHand, m.unit), formatQuantity(m.reorderLevel, m.unit),
          ])} />
        <ReportTable title="All stock movements" head={["Type", "Value"]}
          rows={report.byType.map((r) => [r.movementType.replace(/_/g, " "), formatMoney(r.value)])} />
      </div>
    </div>
  );
}

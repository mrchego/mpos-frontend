"use client";

import { useState } from "react";
import { useQuery } from "@apollo/client/react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { LoadingOverlay } from "@/components/loading";
import { toGraphQLError } from "@/lib/graphql-client";
import { toDocument } from "@/lib/apollo/documents";
import { formatQuantity } from "@/lib/quantity";
import { useCompanyMoney } from "@/lib/use-company-money";
import { INVENTORY_REPORT_QUERY } from "./query";
import type { InventoryReportRow } from "./type";

const REPORT_DOC = toDocument(INVENTORY_REPORT_QUERY);

export function ReportTab() {
  const { formatMoney } = useCompanyMoney();
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const { data, previousData, error, loading } = useQuery<{
    inventoryReport: InventoryReportRow[];
  }>(REPORT_DOC, {
    variables: {
      period: dateFrom || dateTo ? { dateFrom: dateFrom || null, dateTo: dateTo || null } : null,
    },
  });
  const rows = (data ?? previousData)?.inventoryReport ?? [];

  if (error) {
    return (
      <div className="p-4 text-sm text-red-600">
        Failed to load the report. {toGraphQLError(error).message}
      </div>
    );
  }

  // Money total of the closing value column (a sum of already-rounded row values).
  const totalValue = rows.reduce((sum, r) => sum + Number(r.value), 0);

  return (
    <div className="overflow-hidden rounded-md border">
      <div className="flex flex-wrap items-end gap-3 px-4 py-4">
        <div>
          <Label>From</Label>
          <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-auto" />
        </div>
        <div>
          <Label>To</Label>
          <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-auto" />
        </div>
        {(dateFrom || dateTo) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setDateFrom("");
              setDateTo("");
            }}
          >
            Clear
          </Button>
        )}
        <p className="basis-full text-xs text-muted-foreground sm:ml-auto sm:basis-auto">
          Opening + purchases + additions − subtractions − usage = closing. Value uses today&apos;s
          average cost.
        </p>
      </div>

      <div className="relative overflow-x-auto" aria-busy={loading}>
        {loading && !data && !previousData && <LoadingOverlay />}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="sticky left-0 z-10 bg-background">Ingredient</TableHead>
              <TableHead className="hidden md:table-cell">Category</TableHead>
              <TableHead className="text-right">Opening</TableHead>
              <TableHead className="text-right">Purchases</TableHead>
              <TableHead className="hidden sm:table-cell text-right">Additions</TableHead>
              <TableHead className="hidden sm:table-cell text-right">Subtractions</TableHead>
              <TableHead className="text-right">Usage</TableHead>
              <TableHead className="text-right">Closing</TableHead>
              <TableHead className="hidden md:table-cell text-right">Value</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length ? (
              rows.map((r) => {
                const u = r.rawMaterial.unit;
                return (
                  <TableRow key={r.rawMaterial.id}>
                    <TableCell className="sticky left-0 z-10 bg-background">
                      <div className="font-medium">{r.rawMaterial.name}</div>
                      <div className="text-xs text-muted-foreground">{r.rawMaterial.code}</div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                      {r.rawMaterial.category?.name ?? "—"}
                    </TableCell>
                    <TableCell className="text-right">{formatQuantity(r.opening, u)}</TableCell>
                    <TableCell className="text-right">{formatQuantity(r.purchases, u)}</TableCell>
                    <TableCell className="hidden sm:table-cell text-right">
                      {formatQuantity(r.additions, u)}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell text-right">
                      {formatQuantity(r.subtractions, u)}
                    </TableCell>
                    <TableCell className="text-right">{formatQuantity(r.usage, u)}</TableCell>
                    <TableCell className="text-right font-medium">
                      {formatQuantity(r.closing, u)}
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-right">
                      {formatMoney(r.value)}
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={9} className="h-24 text-center">
                  {loading ? null : "No raw materials to report on yet."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
          {rows.length > 0 && (
            <TableFooter>
              <TableRow>
                <TableCell colSpan={8} className="hidden md:table-cell text-right font-medium">
                  Total stock value
                </TableCell>
                <TableCell className="hidden md:table-cell text-right font-medium">
                  {formatMoney(totalValue)}
                </TableCell>
              </TableRow>
            </TableFooter>
          )}
        </Table>
      </div>
    </div>
  );
}

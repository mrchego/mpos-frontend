"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@apollo/client/react";
import type { PaginationState } from "@tanstack/react-table";
import { Undo2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchableSelect, type SelectItem } from "@/components/searchable-select";
import { useAuth } from "@/components/auth-provider";
import { toGraphQLError } from "@/lib/graphql-client";
import { toDocument } from "@/lib/apollo/documents";
import { formatQuantity, formatUnitCost } from "@/lib/quantity";
import { useCompanyMoney } from "@/lib/use-company-money";
import { useCompanyTime } from "@/lib/use-company-time";
import { InventoryTable, type InventoryColumn } from "./inventory-table";
import { RAW_MATERIAL_OPTIONS_QUERY, STOCK_MOVEMENTS_QUERY } from "./query";
import { ReverseMovementDialog } from "./reverse-movement-dialog";
import type { MovementType, StockMovement, StockMovementConnection } from "./type";

const MOVEMENTS_DOC = toDocument(STOCK_MOVEMENTS_QUERY);
const OPTIONS_DOC = toDocument(RAW_MATERIAL_OPTIONS_QUERY);
const ALL = "";

const TYPE_LABEL: Record<MovementType, string> = {
  opening: "Opening stock",
  purchase: "Purchase",
  addition: "Addition",
  transfer_in: "Transfer in",
  usage: "Usage",
  subtraction: "Subtraction",
  wastage: "Wastage",
  transfer_out: "Transfer out",
  reversal: "Reversal",
};
const TYPE_ITEMS: SelectItem[] = [
  { value: ALL, label: "All types" },
  ...(Object.keys(TYPE_LABEL) as MovementType[]).map((t) => ({ value: t, label: TYPE_LABEL[t] })),
];

export function MovementsTab({ onChanged }: { onChanged: () => void }) {
  const { hasPermission } = useAuth();
  const { currency } = useCompanyMoney();
  const { formatDateTime } = useCompanyTime();
  const canReverse = hasPermission("inventory.reverse_movement");

  const [materialId, setMaterialId] = useState(ALL);
  const [movementType, setMovementType] = useState(ALL);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [reversing, setReversing] = useState<StockMovement | null>(null);
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 20 });
  const firstPage = () => setPagination((p) => ({ ...p, pageIndex: 0 }));

  const { data, previousData, error, loading, refetch } = useQuery<{
    stockMovements: StockMovementConnection;
  }>(MOVEMENTS_DOC, {
    variables: {
      rawMaterialId: materialId || undefined,
      movementType: movementType || undefined,
      occurred: dateFrom || dateTo ? { dateFrom: dateFrom || null, dateTo: dateTo || null } : null,
      limit: pagination.pageSize,
      offset: pagination.pageIndex * pagination.pageSize,
    },
  });
  const current = data ?? previousData;

  const { data: optionData } = useQuery<{
    rawMaterials: { items: { id: string; name: string; code: string }[] };
  }>(OPTIONS_DOC);
  const materialItems = useMemo<SelectItem[]>(
    () => [
      { value: ALL, label: "All materials" },
      ...(optionData?.rawMaterials.items ?? []).map((m) => ({
        value: m.id,
        label: m.name,
        hint: m.code,
      })),
    ],
    [optionData],
  );

  const reload = () => {
    refetch().catch(() => undefined);
    onChanged();
  };

  if (error) {
    return (
      <div className="p-4 text-sm text-red-600">
        Failed to load stock movements. {toGraphQLError(error).message}
      </div>
    );
  }

  const columns: InventoryColumn<StockMovement>[] = [
    {
      id: "when",
      header: "Date",
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-sm">{formatDateTime(row.original.occurredAt)}</span>
      ),
    },
    {
      id: "material",
      header: "Material",
      cell: ({ row }) => (
        <div>
          <div>{row.original.materialName || "—"}</div>
          <div className="text-xs text-muted-foreground">{row.original.materialCode}</div>
        </div>
      ),
    },
    {
      id: "type",
      header: "Type",
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <Badge variant="outline">{TYPE_LABEL[row.original.movementType]}</Badge>
          {row.original.isReversed && (
            <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200">
              Reversed
            </Badge>
          )}
        </div>
      ),
    },
    {
      id: "quantity",
      header: "Quantity",
      cell: ({ row }) => {
        const n = Number(row.original.quantity);
        return (
          <span className={n < 0 ? "text-red-600" : "text-green-700 dark:text-green-400"}>
            {n > 0 ? "+" : ""}
            {formatQuantity(row.original.quantity, row.original.unit)}
          </span>
        );
      },
    },
    {
      id: "balance",
      header: "Balance after",
      meta: { className: "hidden md:table-cell" },
      cell: ({ row }) => formatQuantity(row.original.quantityAfter, row.original.unit),
    },
    {
      id: "cost",
      header: "Unit cost",
      meta: { className: "hidden lg:table-cell" },
      cell: ({ row }) => formatUnitCost(row.original.unitCost, currency),
    },
    {
      id: "note",
      header: "Note",
      meta: { className: "hidden lg:table-cell" },
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">{row.original.note || "—"}</span>
      ),
    },
    ...(canReverse
      ? [
          {
            id: "actions",
            header: () => <div className="text-right">Actions</div>,
            cell: ({ row }) => {
              const m = row.original;
              // The server refuses these two cases; hiding the button saves a wasted click.
              const reversible = m.movementType !== "reversal" && !m.isReversed;
              return (
                <div className="flex justify-end">
                  {reversible && (
                    <Button size="sm" variant="ghost" onClick={() => setReversing(m)}>
                      <Undo2 className="mr-1.5 h-4 w-4" />
                      Reverse
                    </Button>
                  )}
                </div>
              );
            },
          } satisfies InventoryColumn<StockMovement>,
        ]
      : []),
  ];

  return (
    <>
      <InventoryTable
        columns={columns}
        data={current?.stockMovements.items ?? []}
        totalCount={current?.stockMovements.totalCount ?? 0}
        isLoading={loading && !current}
        pagination={pagination}
        onPaginationChange={setPagination}
        emptyText="No stock movements for these filters."
        toolbar={
          <>
            <div className="w-full sm:w-52">
              <SearchableSelect
                value={materialId}
                onChange={(v) => {
                  setMaterialId(v);
                  firstPage();
                }}
                items={materialItems}
                aria-label="Filter by material"
              />
            </div>
            <div className="w-full sm:w-44">
              <SearchableSelect
                value={movementType}
                onChange={(v) => {
                  setMovementType(v);
                  firstPage();
                }}
                items={TYPE_ITEMS}
                searchable={false}
                aria-label="Filter by type"
              />
            </div>
            <div className="flex items-center gap-1">
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  firstPage();
                }}
                className="w-auto"
                aria-label="From date"
              />
              <span className="text-xs text-muted-foreground">to</span>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  firstPage();
                }}
                className="w-auto"
                aria-label="To date"
              />
            </div>
          </>
        }
      />
      <ReverseMovementDialog
        movement={reversing}
        onClose={() => setReversing(null)}
        onSaved={() => {
          setReversing(null);
          reload();
        }}
      />
    </>
  );
}

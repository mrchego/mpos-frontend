"use client";

import { Badge } from "@/components/ui/badge";
import type { InventoryColumn } from "./inventory-table";
import { RawMaterialRowActions } from "./raw-material-row-actions";
import type { RawMaterial } from "./type";
import { formatQuantity, formatUnitCost } from "@/lib/quantity";
import type { MoneyInput } from "@/lib/money";

export function getRawMaterialColumns(args: {
  reload: () => void;
  currency: string;
  formatMoney: (v: MoneyInput) => string;
}): InventoryColumn<RawMaterial>[] {
  const { reload, currency, formatMoney } = args;
  return [
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }) => (
        <div>
          <div className="font-medium">{row.original.name}</div>
          {/* the code folds in below the name on phones instead of vanishing */}
          <div className="mt-0.5 text-xs text-muted-foreground sm:hidden">{row.original.code}</div>
        </div>
      ),
    },
    {
      accessorKey: "code",
      header: "Code",
      meta: { className: "hidden sm:table-cell" },
    },
    {
      id: "category",
      header: "Category",
      meta: { className: "hidden md:table-cell" },
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">{row.original.category?.name ?? "—"}</span>
      ),
    },
    {
      id: "buyingPrice",
      header: "Buying price",
      meta: { className: "hidden lg:table-cell" },
      cell: ({ row }) => (
        <span>
          {formatUnitCost(row.original.buyingPrice, currency)}
          <span className="text-xs text-muted-foreground"> / {row.original.unit}</span>
        </span>
      ),
    },
    {
      id: "inventory",
      header: "In stock",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <span className={row.original.isLowStock ? "font-medium text-red-600" : undefined}>
            {formatQuantity(row.original.quantityOnHand, row.original.unit)}
          </span>
          {row.original.isLowStock && (
            <Badge className="bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300">Low</Badge>
          )}
        </div>
      ),
    },
    {
      id: "value",
      header: "Value",
      meta: { className: "hidden md:table-cell" },
      cell: ({ row }) => formatMoney(row.original.stockValue),
    },
    {
      accessorKey: "isActive",
      header: "Status",
      cell: ({ row }) => (
        <Badge
          className={
            row.original.isActive
              ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
              : "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300"
          }
        >
          {row.original.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: () => <div className="text-right">Actions</div>,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <RawMaterialRowActions target={row.original} onChanged={reload} />
        </div>
      ),
    },
  ];
}

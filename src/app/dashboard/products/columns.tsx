"use client";

import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ManagedProduct } from "./type";
import { type ColumnDef } from "@tanstack/react-table"; // CHANGED: type-only import
import { ArrowUpDown } from "lucide-react";
import { ProductRowActions } from "./product-row-actions";
import { type DataTableFeatures } from "./data-table-features"; // NEW
import { type MoneyInput } from "@/lib/money";
import { resolveMediaUrl } from "@/lib/media";
import { TAX_CLASSES } from "./product-fields";
// NEW: v9 ColumnDef takes the features type first, then the row type
type ProductColumn = ColumnDef<DataTableFeatures, ManagedProduct>;

export function getProductColumns(
  mutateProducts: () => void,
  canSelect: boolean,
  formatMoney: (v: MoneyInput) => string,
): ProductColumn[] { // CHANGED
  const columns: ProductColumn[] = []; // CHANGED

  if (canSelect) {
    columns.push({
      id: "select",
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
        />
      ),
      enableSorting: false,
      enableHiding: false,
    });
  }

  columns.push(
    {
      accessorKey: "name",
      header: ({ column }) => (
        <div
          className="flex items-center cursor-pointer text-sm select-none"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Name <ArrowUpDown className="ml-2 h-4 w-4 opacity-70" />
        </div>
      ),
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          {row.original.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={resolveMediaUrl(row.original.image.url)} alt="" loading="lazy" className="size-9 shrink-0 rounded-md border object-cover" />
          ) : (
            <div className="size-9 shrink-0 rounded-md bg-muted" aria-hidden />
          )}
          <div className="min-w-0">
            <div>{row.original.name}</div>
            {/* SKU folds in here below sm instead of disappearing */}
            <div className="sm:hidden text-xs text-muted-foreground mt-0.5">
              {row.original.sku}
            </div>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "sku",
      header: "SKU",
      meta: { className: "hidden sm:table-cell" },
    },
    {
      accessorKey: "price",
      header: "Price",
      cell: ({ row }) => formatMoney(row.original.price),
    },
    {
      accessorKey: "barcode",
      header: "Barcode",
      meta: { className: "hidden xl:table-cell" },
    },
    {
      accessorKey: "taxClass",
      header: "Tax",
      meta: { className: "hidden lg:table-cell" },
      cell: ({ row }) => TAX_CLASSES.find((t) => t.value === row.original.taxClass)?.label,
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
  accessorKey: "createdAt",
  header: "Created",
  meta: { className: "hidden md:table-cell" },
  cell: ({ row }) => {
    const d = new Date(row.original.createdAt);
    return (
      <span className="text-sm text-muted-foreground">
        {d.toLocaleDateString(undefined, {
          year: "numeric",
          month: "short",
          day: "2-digit",
        })}
      </span>
    );
  },
},
    {
      id: "actions",
      header: () => <div className="text-right">Actions</div>,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <ProductRowActions target={row.original} mutateProducts={mutateProducts} />
        </div>
      ),
      enableHiding: false,
    },
  );

  return columns;
}

"use client";

// One server-paged table for every inventory tab, built the same way as the products table
// (TanStack Table v9, limit/offset paging done by GraphQL). The tabs own the data and the
// filters; this only draws rows and the footer.

import {
  useTable,
  columnVisibilityFeature,
  metaHelper,
  rowPaginationFeature,
  tableFeatures,
  type ColumnDef,
  type PaginationState,
} from "@tanstack/react-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DataTablePagination } from "@/components/data-table-pagination";
import { LoadingOverlay } from "@/components/loading";
import { useIsMobile } from "@/hooks/use-mobile";
import type { ReactNode } from "react";

const features = tableFeatures({
  columnVisibilityFeature, // row.getVisibleCells() lives here
  rowPaginationFeature,
  columnMeta: metaHelper<{ className?: string }>(),
});
export type InventoryTableFeatures = typeof features;
export type InventoryColumn<T extends Record<string, any>> = ColumnDef<InventoryTableFeatures, T>;

type Row_ = { id: string } & Record<string, any>;

type Props<T extends Row_> = {
  columns: InventoryColumn<T>[];
  data: T[];
  totalCount: number;
  isLoading?: boolean;
  pagination: PaginationState;
  onPaginationChange: (p: PaginationState) => void;
  emptyText: string;
  toolbar?: ReactNode;
};

export function InventoryTable<T extends Row_>({
  columns,
  data,
  totalCount,
  isLoading = false,
  pagination,
  onPaginationChange,
  emptyText,
  toolbar,
}: Props<T>) {
  const isMobile = useIsMobile();
  const pageCount = Math.max(1, Math.ceil(totalCount / pagination.pageSize));

  const table = useTable({
    features,
    data,
    columns,
    getRowId: (row) => row.id,
    manualPagination: true,
    pageCount,
    state: { pagination },
    onPaginationChange: (updater) => {
      const next = typeof updater === "function" ? updater(pagination) : updater;
      onPaginationChange(next);
    },
  });

  return (
    <div className="overflow-hidden rounded-md border">
      {toolbar && (
        <div className="flex flex-col gap-2 px-4 py-4 sm:flex-row sm:flex-wrap sm:items-center">
          {toolbar}
        </div>
      )}

      <div className="relative overflow-x-auto" aria-busy={isLoading}>
        {isLoading && <LoadingOverlay />}
        {isMobile ? (
          // Phones: one card per row, "label: value", so nothing scrolls sideways.
          <div className="divide-y border-t">
            {table.getRowModel().rows.map((row) => (
              <dl key={row.id} className="space-y-2 p-4 text-sm">
                {row.getVisibleCells().map((cell) => {
                  const label = cell.column.columnDef.header;
                  // Text headers become labels; function headers (Actions) get the full row.
                  return typeof label === "string" ? (
                    <div key={cell.id} className="flex items-start justify-between gap-4">
                      <dt className="shrink-0 text-muted-foreground">{label}</dt>
                      <dd className="min-w-0 break-words text-right">
                        <table.FlexRender cell={cell} />
                      </dd>
                    </div>
                  ) : (
                    <div key={cell.id} className="flex justify-end">
                      <table.FlexRender cell={cell} />
                    </div>
                  );
                })}
              </dl>
            ))}
            {!table.getRowModel().rows.length && (
              <p className="p-6 text-center text-sm">{isLoading ? null : emptyText}</p>
            )}
          </div>
        ) : (
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((hg) => (
              <TableRow key={hg.id}>
                {hg.headers.map((header) => (
                  <TableHead key={header.id} className={header.column.columnDef.meta?.className}>
                    {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className={cell.column.columnDef.meta?.className}>
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  {isLoading ? null : emptyText}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        )}
      </div>

      <DataTablePagination table={table} />
    </div>
  );
}

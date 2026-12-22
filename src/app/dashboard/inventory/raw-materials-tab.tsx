"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@apollo/client/react";
import type { PaginationState } from "@tanstack/react-table";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetTrigger } from "@/components/ui/sheet";
import { SearchableSelect, type SelectItem } from "@/components/searchable-select";
import { useAuth } from "@/components/auth-provider";
import { toGraphQLError } from "@/lib/graphql-client";
import { toDocument } from "@/lib/apollo/documents";
import { useCompanyMoney } from "@/lib/use-company-money";
import { InventoryTable } from "./inventory-table";
import { getRawMaterialColumns } from "./raw-material-columns";
import { RawMaterialFormSheet } from "./raw-material-form-sheet";
import { CATEGORIES_QUERY, RAW_MATERIALS_QUERY } from "./query";
import { useDebouncedValue } from "./use-debounced-value";
import type { CategoryConnection, RawMaterialConnection } from "./type";

// Parsed once at module load: stable references keep useQuery from re-running every render.
const MATERIALS_DOC = toDocument(RAW_MATERIALS_QUERY);
const CATEGORIES_DOC = toDocument(CATEGORIES_QUERY);
const ALL_CATEGORIES = "";

type Status = "all" | "active" | "inactive";

export function RawMaterialsTab({ onChanged }: { onChanged: () => void }) {
  const { hasPermission } = useAuth();
  const { currency, formatMoney } = useCompanyMoney();
  const canCreate = hasPermission("inventory.add_rawmaterial");

  const [status, setStatus] = useState<Status>("all");
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput);
  const [categoryId, setCategoryId] = useState(ALL_CATEGORIES);
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 20 });

  const firstPage = () => setPagination((p) => ({ ...p, pageIndex: 0 }));

  const { data, previousData, error, loading, refetch } = useQuery<{
    rawMaterials: RawMaterialConnection;
  }>(MATERIALS_DOC, {
    variables: {
      isActive: status === "all" ? undefined : status === "active",
      search: search || undefined,
      categoryId: categoryId || undefined,
      lowStockOnly,
      limit: pagination.pageSize,
      offset: pagination.pageIndex * pagination.pageSize,
    },
  });
  const current = data ?? previousData;

  const { data: categoryData } = useQuery<{ rawMaterialCategories: CategoryConnection }>(
    CATEGORIES_DOC,
    { variables: { limit: 200 } },
  );
  const categoryItems = useMemo<SelectItem[]>(
    () => [
      { value: ALL_CATEGORIES, label: "All categories" },
      ...(categoryData?.rawMaterialCategories.items ?? []).map((c) => ({
        value: c.id,
        label: c.name,
      })),
    ],
    [categoryData],
  );

  const reload = () => {
    refetch().catch(() => undefined);
    onChanged(); // the summary cards above the tabs
  };

  if (error) {
    return (
      <div className="p-4 text-sm text-red-600">
        Failed to load raw materials. {toGraphQLError(error).message}
      </div>
    );
  }

  const columns = getRawMaterialColumns({ reload, currency, formatMoney });

  return (
    <InventoryTable
      columns={columns}
      data={current?.rawMaterials.items ?? []}
      totalCount={current?.rawMaterials.totalCount ?? 0}
      isLoading={loading && !current}
      pagination={pagination}
      onPaginationChange={setPagination}
      emptyText="No raw materials found."
      toolbar={
        <>
          <Input
            placeholder="Search by name or code..."
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              firstPage();
            }}
            className="w-full sm:max-w-xs"
          />
          <div className="w-full sm:w-48">
            <SearchableSelect
              value={categoryId}
              onChange={(v) => {
                setCategoryId(v);
                firstPage();
              }}
              items={categoryItems}
              aria-label="Filter by category"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1 sm:ml-auto">
            {(["all", "active", "inactive"] as const).map((v) => (
              <Button
                key={v}
                size="sm"
                variant={status === v ? "default" : "outline"}
                onClick={() => {
                  setStatus(v);
                  firstPage();
                }}
              >
                {v[0].toUpperCase() + v.slice(1)}
              </Button>
            ))}
            <Button
              size="sm"
              variant={lowStockOnly ? "default" : "outline"}
              onClick={() => {
                setLowStockOnly((v) => !v);
                firstPage();
              }}
            >
              Low stock
            </Button>
            {canCreate && (
              <Sheet open={createOpen} onOpenChange={setCreateOpen}>
                <SheetTrigger render={<Button size="sm" className="sm:ml-2" />}>
                  <>
                    <Plus className="mr-1.5 h-4 w-4" />
                    Add raw material
                  </>
                </SheetTrigger>
                <RawMaterialFormSheet
                  onSaved={() => {
                    setCreateOpen(false);
                    reload();
                  }}
                />
              </Sheet>
            )}
          </div>
        </>
      }
    />
  );
}

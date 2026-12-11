"use client";

import { useState } from "react";
import { useQuery } from "@apollo/client/react";
import type { PaginationState } from "@tanstack/react-table";
import { useAuth } from "@/components/auth-provider";
import { RequireAuth } from "@/components/require-auth";
import { toGraphQLError } from "@/lib/graphql-client";
import { toDocument } from "@/lib/apollo/documents";
import { PRODUCTS_QUERY } from "./query";
import type { ProductConnection } from "./type";
import { getProductColumns } from "./columns";
import { ProductDataTable } from "./data-table";
import { useCompanyMoney } from "@/lib/use-company-money";

export type CreatedRange = { start?: string; end?: string };

// Parsed once at module load: a stable reference keeps useQuery from re-running every render.
const PRODUCTS_DOC = toDocument(PRODUCTS_QUERY);

export default function ProductsPage() {
  return (
    <RequireAuth>
      <ProductsPageContent />
    </RequireAuth>
  );
}

function ProductsPageContent() {
  const { hasPermission } = useAuth();
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [search, setSearch] = useState("");
  const [createdRange, setCreatedRange] = useState<CreatedRange>({});
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 20,
  });

  const isActive = statusFilter === "all" ? undefined : statusFilter === "active";

  const canView = hasPermission("products.view_product");
  const canSelect = hasPermission("products.change_product") || hasPermission("products.delete_product");

  const createdVar =
    createdRange.start || createdRange.end
      ? { start: createdRange.start ?? null, end: createdRange.end ?? null }
      : null;

  // Hooks must run on every render, so this (and useCompanyMoney below) sit ABOVE the early
  // returns. `skip` is the Apollo equivalent of SWR's null key: no request without permission.
  const { data, previousData, error, loading, refetch } = useQuery<{ products: ProductConnection }>(
    PRODUCTS_DOC,
    {
      variables: {
        isActive,
        search: search || undefined,
        created: createdVar,
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
      },
      skip: !canView,
    },
  );
  // previousData replaces SWR's keepPreviousData: keep showing the last page while the next loads.
  const current = data ?? previousData;
  const reload = () => {
    refetch().catch(() => undefined);
  };
  const { formatMoney } = useCompanyMoney();

  if (!canView) {
    return (
      <div className="p-8 text-sm text-muted-foreground">
        You don't have permission to view products.
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-sm text-red-600">
        Failed to load products. {toGraphQLError(error).message}
      </div>
    );
  }

  const columns = getProductColumns(reload, canSelect, formatMoney);

  return (
    <div>
      <div className="mb-6">
  <h1 className="text-xl font-semibold">Products</h1>
  <p className="text-sm text-muted-foreground">
    Manage your company's product catalog. Actions are limited to your assigned permissions.
  </p>
</div>
      <ProductDataTable
        columns={columns}
        data={current?.products.items ?? []}
        totalCount={current?.products.totalCount ?? 0}
        isLoading={loading && !current}
        statusFilter={statusFilter}
        onStatusFilterChange={(v) => {
          setStatusFilter(v);
          setPagination((p) => ({ ...p, pageIndex: 0 }));
        }}
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPagination((p) => ({ ...p, pageIndex: 0 }));
        }}
        createdRange={createdRange}
        onCreatedRangeChange={(r) => {
          setCreatedRange(r);
          setPagination((p) => ({ ...p, pageIndex: 0 }));
        }}
        pagination={pagination}
        onPaginationChange={setPagination}
        onChanged={reload}
      />
    </div>
  );
}
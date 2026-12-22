"use client";

import { useState } from "react";
import { useQuery } from "@apollo/client/react";
import type { PaginationState } from "@tanstack/react-table";
import { toast } from "react-toastify";
import { Edit, MoreHorizontal, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/components/auth-provider";
import { useConfirm } from "@/components/confirm-provider";
import { gqlFetch, GraphQLError, toGraphQLError } from "@/lib/graphql-client";
import { toDocument } from "@/lib/apollo/documents";
import { CategoryDialog } from "./category-dialog";
import { InventoryTable, type InventoryColumn } from "./inventory-table";
import { CATEGORIES_QUERY } from "./query";
import { DELETE_CATEGORY_MUTATION } from "./mutation";
import { useDebouncedValue } from "./use-debounced-value";
import type { CategoryConnection, RawMaterialCategory } from "./type";

const CATEGORIES_DOC = toDocument(CATEGORIES_QUERY);

export function CategoriesTab() {
  const { hasPermission } = useAuth();
  const confirm = useConfirm();
  const canManage = hasPermission("inventory.manage_categories");

  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput);
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 20 });
  // One dialog for the whole tab: `editing` is the category being edited, or null for "new".
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<RawMaterialCategory | null>(null);

  const { data, previousData, error, loading, refetch } = useQuery<{
    rawMaterialCategories: CategoryConnection;
  }>(CATEGORIES_DOC, {
    variables: {
      search: search || undefined,
      limit: pagination.pageSize,
      offset: pagination.pageIndex * pagination.pageSize,
    },
  });
  const current = data ?? previousData;
  const reload = () => {
    refetch().catch(() => undefined);
  };

  const remove = async (category: RawMaterialCategory) => {
    const ok = await confirm({
      description: `Delete the category "${category.name}"? It can only be deleted when no raw material uses it.`,
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!ok) return;
    try {
      const data = await gqlFetch<{
        deleteRawMaterialCategory: { success: boolean; errors?: { message: string }[] | null };
      }>(DELETE_CATEGORY_MUTATION, { categoryId: category.id });
      if (data.deleteRawMaterialCategory.success) {
        toast.success("Category deleted.");
        reload();
      } else {
        toast.error(data.deleteRawMaterialCategory.errors?.[0]?.message ?? "Could not delete.");
      }
    } catch (err) {
      toast.error(err instanceof GraphQLError ? err.message : "Something went wrong.");
    }
  };

  if (error) {
    return (
      <div className="p-4 text-sm text-red-600">
        Failed to load categories. {toGraphQLError(error).message}
      </div>
    );
  }

  const columns: InventoryColumn<RawMaterialCategory>[] = [
    { accessorKey: "name", header: "Name" },
    {
      accessorKey: "description",
      header: "Description",
      meta: { className: "hidden sm:table-cell" },
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">{row.original.description || "—"}</span>
      ),
    },
    ...(canManage
      ? [
          {
            id: "actions",
            header: () => <div className="text-right">Actions</div>,
            cell: ({ row }) => (
              <div className="flex justify-end">
                <DropdownMenu>
                  <DropdownMenuTrigger render={<Button variant="ghost" className="h-8 w-8 p-0" />}>
                    <>
                      <span className="sr-only">Open menu</span>
                      <MoreHorizontal className="h-4 w-4" />
                    </>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    <DropdownMenuItem
                      onClick={() => {
                        setEditing(row.original);
                        setDialogOpen(true);
                      }}
                    >
                      <Edit className="mr-2 h-4 w-4" />
                      Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => remove(row.original)}
                      className="text-red-600 focus:text-red-600"
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ),
          } satisfies InventoryColumn<RawMaterialCategory>,
        ]
      : []),
  ];

  return (
    <>
      <InventoryTable
        columns={columns}
        data={current?.rawMaterialCategories.items ?? []}
        totalCount={current?.rawMaterialCategories.totalCount ?? 0}
        isLoading={loading && !current}
        pagination={pagination}
        onPaginationChange={setPagination}
        emptyText="No categories yet. Add one to organise your raw materials."
        toolbar={
          <>
            <Input
              placeholder="Search categories..."
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPagination((p) => ({ ...p, pageIndex: 0 }));
              }}
              className="w-full sm:max-w-xs"
            />
            {canManage && (
              <Button
                size="sm"
                className="sm:ml-auto"
                onClick={() => {
                  setEditing(null);
                  setDialogOpen(true);
                }}
              >
                <Plus className="mr-1.5 h-4 w-4" />
                Add category
              </Button>
            )}
          </>
        }
      />
      {canManage && (
        <CategoryDialog
          category={editing ?? undefined}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          onSaved={() => {
            setDialogOpen(false);
            reload();
          }}
        />
      )}
    </>
  );
}

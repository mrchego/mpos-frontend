"use client";

import { useState } from "react";
import { toast } from "react-toastify";
import { Edit, MoreHorizontal, PackageCheck, PackageX, SlidersHorizontal, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet } from "@/components/ui/sheet";
import { useAuth } from "@/components/auth-provider";
import { useConfirm } from "@/components/confirm-provider";
import { gqlFetch, GraphQLError } from "@/lib/graphql-client";
import { AdjustStockDialog } from "./adjust-stock-dialog";
import { RawMaterialFormSheet } from "./raw-material-form-sheet";
import { DELETE_RAW_MATERIAL_MUTATION, UPDATE_RAW_MATERIAL_MUTATION } from "./mutation";
import type { RawMaterial } from "./type";

export function RawMaterialRowActions({
  target,
  onChanged,
}: {
  target: RawMaterial;
  onChanged: () => void;
}) {
  const { hasPermission } = useAuth();
  const confirm = useConfirm();
  const [editOpen, setEditOpen] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const canChange = hasPermission("inventory.change_rawmaterial");
  const canDelete = hasPermission("inventory.delete_rawmaterial");
  const canAdjust =
    hasPermission("inventory.adjust_stock") || hasPermission("inventory.record_wastage");

  if (!canChange && !canDelete && !canAdjust) return null;

  // Both actions share one shape: confirm -> call -> toast -> reload.
  const run = async (
    options: { description: string; label: string; destructive?: boolean },
    call: () => Promise<{ success: boolean; errors?: { message: string }[] | null }>,
    successText: string,
  ) => {
    if (busy) return;
    const ok = await confirm({
      description: options.description,
      confirmLabel: options.label,
      destructive: options.destructive,
    });
    if (!ok) return;
    setBusy(true);
    try {
      const result = await call();
      if (result.success) {
        toast.success(successText);
        onChanged();
      } else {
        toast.error(result.errors?.[0]?.message ?? "Action failed.");
      }
    } catch (err) {
      toast.error(err instanceof GraphQLError ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = () =>
    run(
      {
        label: target.isActive ? "Deactivate" : "Activate",
        description: target.isActive
          ? `Deactivate ${target.name}? Its stock history is kept.`
          : `Reactivate ${target.name}?`,
      },
      async () =>
        (
          await gqlFetch<{ updateRawMaterial: { success: boolean; errors?: { message: string }[] } }>(
            UPDATE_RAW_MATERIAL_MUTATION,
            { input: { rawMaterialId: target.id, isActive: !target.isActive } },
          )
        ).updateRawMaterial,
      target.isActive ? "Raw material deactivated." : "Raw material activated.",
    );

  const remove = () =>
    run(
      {
        label: "Delete",
        destructive: true,
        description: `Permanently delete ${target.name}? Only materials that never held stock can be deleted; otherwise deactivate it.`,
      },
      async () =>
        (
          await gqlFetch<{ deleteRawMaterial: { success: boolean; errors?: { message: string }[] } }>(
            DELETE_RAW_MATERIAL_MUTATION,
            { rawMaterialId: target.id },
          )
        ).deleteRawMaterial,
      "Raw material deleted.",
    );

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" className="h-8 w-8 p-0" />}>
          <>
            <span className="sr-only">Open menu</span>
            <MoreHorizontal className="h-4 w-4" />
          </>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <div className="px-2 py-1.5 text-sm font-semibold">Actions</div>
          <DropdownMenuSeparator />
          {canAdjust && (
            <DropdownMenuItem onClick={() => setAdjustOpen(true)}>
              <SlidersHorizontal className="mr-2 h-4 w-4" />
              Adjust stock
            </DropdownMenuItem>
          )}
          {canChange && (
            <>
              <DropdownMenuItem onClick={() => setEditOpen(true)}>
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem onClick={toggleActive} disabled={busy}>
                {target.isActive ? (
                  <PackageX className="mr-2 h-4 w-4" />
                ) : (
                  <PackageCheck className="mr-2 h-4 w-4" />
                )}
                {target.isActive ? "Deactivate" : "Activate"}
              </DropdownMenuItem>
            </>
          )}
          {canDelete && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={remove}
                disabled={busy}
                className="text-red-600 focus:text-red-600"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {canChange && (
        <Sheet open={editOpen} onOpenChange={setEditOpen}>
          <RawMaterialFormSheet
            material={target}
            onSaved={() => {
              setEditOpen(false);
              onChanged();
            }}
          />
        </Sheet>
      )}
      {canAdjust && (
        <AdjustStockDialog
          material={target}
          open={adjustOpen}
          onOpenChange={setAdjustOpen}
          onSaved={() => {
            setAdjustOpen(false);
            onChanged();
          }}
        />
      )}
    </>
  );
}

"use client";

import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/components/auth-provider";
import { gqlFetch, GraphQLError } from "@/lib/graphql-client";
import { QUANTITY_STEP, UNIT_COST_STEP, formatQuantity } from "@/lib/quantity";
import { ADJUST_STOCK_MUTATION } from "./mutation";
import type { MutationError, RawMaterial, StockAdjustmentKind } from "./type";

const KIND_LABEL: Record<StockAdjustmentKind, string> = {
  ADD: "Add stock",
  SUBTRACT: "Remove stock",
  WASTAGE: "Wastage",
};

export function AdjustStockDialog({
  material,
  open,
  onOpenChange,
  onSaved,
}: {
  material: RawMaterial;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const { hasPermission } = useAuth();
  // Mirrors the server: add/subtract need adjust_stock, wastage needs record_wastage.
  const kinds = (["ADD", "SUBTRACT", "WASTAGE"] as StockAdjustmentKind[]).filter((k) =>
    k === "WASTAGE"
      ? hasPermission("inventory.record_wastage")
      : hasPermission("inventory.adjust_stock"),
  );

  const [kind, setKind] = useState<StockAdjustmentKind>(kinds[0] ?? "ADD");
  const [quantity, setQuantity] = useState("");
  const [unitCost, setUnitCost] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Start clean every time the dialog opens.
  useEffect(() => {
    if (open) {
      setKind(kinds[0] ?? "ADD");
      setQuantity("");
      setUnitCost("");
      setNote("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = await gqlFetch<{
        adjustStock: { success: boolean; errors?: MutationError[] | null };
      }>(ADJUST_STOCK_MUTATION, {
        input: {
          rawMaterialId: material.id,
          kind,
          quantity,
          note,
          ...(kind === "ADD" && unitCost ? { unitCost } : {}),
        },
      });
      if (data.adjustStock.success) {
        toast.success("Stock updated.");
        onSaved();
      } else {
        toast.error(data.adjustStock.errors?.[0]?.message ?? "Could not adjust stock.");
      }
    } catch (err) {
      toast.error(err instanceof GraphQLError ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Adjust stock: {material.name}</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          In stock now: {formatQuantity(material.quantityOnHand, material.unit)}
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-wrap gap-1">
            {kinds.map((k) => (
              <Button
                key={k}
                type="button"
                size="sm"
                variant={kind === k ? "default" : "outline"}
                onClick={() => setKind(k)}
              >
                {KIND_LABEL[k]}
              </Button>
            ))}
          </div>
          <div className={kind === "ADD" ? "grid grid-cols-2 gap-3" : undefined}>
            <div>
              <Label>Quantity ({material.unit})</Label>
              <Input
                type="number"
                step={QUANTITY_STEP}
                min="0"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
              />
            </div>
            {kind === "ADD" && (
              <div>
                <Label>Cost per {material.unit} (optional)</Label>
                <Input
                  type="number"
                  step={UNIT_COST_STEP}
                  min="0"
                  placeholder="Current average"
                  value={unitCost}
                  onChange={(e) => setUnitCost(e.target.value)}
                />
              </div>
            )}
          </div>
          <div>
            <Label>Reason (required)</Label>
            {/* A reason is mandatory on the server too: unexplained stock changes are how
                stock quietly walks out of the door. */}
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={kind === "WASTAGE" ? "e.g. milk spilled" : "e.g. stock count correction"}
              required
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || !quantity || !note.trim()}>
              {submitting ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

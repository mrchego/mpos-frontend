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
import { gqlFetch, GraphQLError } from "@/lib/graphql-client";
import { formatQuantity } from "@/lib/quantity";
import { REVERSE_MOVEMENT_MUTATION } from "./mutation";
import type { MutationError, StockMovement } from "./type";

export function ReverseMovementDialog({
  movement,
  onClose,
  onSaved,
}: {
  /** The movement to reverse; null = dialog closed. */
  movement: StockMovement | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (movement) setNote("");
  }, [movement]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movement) return;
    setSubmitting(true);
    try {
      const data = await gqlFetch<{
        reverseStockMovement: { success: boolean; errors?: MutationError[] | null };
      }>(REVERSE_MOVEMENT_MUTATION, { input: { movementId: movement.id, note } });
      if (data.reverseStockMovement.success) {
        toast.success("Movement reversed.");
        onSaved();
      } else {
        toast.error(data.reverseStockMovement.errors?.[0]?.message ?? "Could not reverse.");
      }
    } catch (err) {
      toast.error(err instanceof GraphQLError ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={!!movement} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reverse movement</DialogTitle>
        </DialogHeader>
        {movement && (
          <p className="text-sm text-muted-foreground">
            This posts an opposite entry of {formatQuantity(movement.quantity, movement.unit)} for{" "}
            {movement.materialName}. The original row is kept: the ledger is never edited.
          </p>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Reason (required)</Label>
            <Input value={note} onChange={(e) => setNote(e.target.value)} required />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || !note.trim()}>
              {submitting ? "Reversing…" : "Reverse"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

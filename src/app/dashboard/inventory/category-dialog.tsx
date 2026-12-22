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
import { CREATE_CATEGORY_MUTATION, UPDATE_CATEGORY_MUTATION } from "./mutation";
import type { MutationError, RawMaterialCategory } from "./type";

// Controlled on purpose (like RoleFormDialog): the row menu that opens it must be able to
// close on its own, so this renders as a SIBLING of the menu.
export function CategoryDialog({
  category,
  open,
  onOpenChange,
  onSaved,
}: {
  /** Omit to create. */
  category?: RawMaterialCategory;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const editing = !!category;
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setName(category?.name ?? "");
      setDescription(category?.description ?? "");
    }
  }, [open, category]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      type Result = { success: boolean; errors?: MutationError[] | null };
      const result: Result = editing
        ? (
            await gqlFetch<{ updateRawMaterialCategory: Result }>(UPDATE_CATEGORY_MUTATION, {
              input: { categoryId: category.id, name, description },
            })
          ).updateRawMaterialCategory
        : (
            await gqlFetch<{ createRawMaterialCategory: Result }>(CREATE_CATEGORY_MUTATION, {
              input: { name, description },
            })
          ).createRawMaterialCategory;
      if (result.success) {
        toast.success(editing ? "Category updated." : "Category created.");
        onSaved();
      } else {
        toast.error(result.errors?.[0]?.message ?? "Could not save category.");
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
          <DialogTitle>{editing ? "Edit category" : "New category"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Category name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div>
            <Label>Description (optional)</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving…" : "Submit"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

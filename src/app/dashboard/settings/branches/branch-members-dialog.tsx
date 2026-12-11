"use client";

import { useEffect, useState } from "react";
import { toast } from "react-toastify";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { gqlFetch, GraphQLError } from "@/lib/graphql-client";
import {
  SET_BRANCH_MEMBERS_MUTATION,
  type BranchUser,
  type BranchWithMembers,
} from "@/lib/branch-queries";

/** Choose which staff may work in a branch. Founders and co-founders always can. */
export function BranchMembersDialog({
  open,
  branch,
  users,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  branch: BranchWithMembers | null;
  users: BranchUser[];
  onOpenChange: (open: boolean) => void;
  onSaved: () => void | Promise<void>;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open && branch) setSelected(new Set(branch.members.map((m) => m.id)));
  }, [open, branch]);

  const toggle = (id: string, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const save = async () => {
    if (!branch) return;
    setSubmitting(true);
    try {
      const d = await gqlFetch<{
        setBranchMembers: { success: boolean; errors?: { message: string }[] };
      }>(SET_BRANCH_MEMBERS_MUTATION, {
        input: { branchId: branch.id, userIds: Array.from(selected) },
      });
      if (d.setBranchMembers.success) {
        toast.success("Staff access updated.");
        await onSaved();
        onOpenChange(false);
      } else {
        toast.error(d.setBranchMembers.errors?.[0]?.message ?? "Could not update access.");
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
          <DialogTitle>Staff access — {branch?.name}</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Founders and co-founders can always enter every branch. Tick the staff who may work
          in this one.
        </p>
        <ul className="max-h-72 space-y-2 overflow-auto">
          {users.length === 0 && (
            <li className="text-sm text-muted-foreground">No staff members yet.</li>
          )}
          {users.map((u) => (
            <li key={u.id}>
              <label className="flex cursor-pointer items-center gap-3 text-sm">
                <Checkbox
                  checked={selected.has(u.id)}
                  onCheckedChange={(v) => toggle(u.id, v === true)}
                />
                <span>
                  {u.fullName || u.email}
                  {u.fullName && (
                    <span className="ml-2 text-xs text-muted-foreground">{u.email}</span>
                  )}
                </span>
              </label>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={save} disabled={submitting}>
            {submitting ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

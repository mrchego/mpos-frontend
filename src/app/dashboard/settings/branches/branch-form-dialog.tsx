"use client";

import { useEffect, useState } from "react";
import { toast } from "react-toastify";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { PhoneInput } from "@/components/phone-input";
import { gqlFetch, GraphQLError } from "@/lib/graphql-client";
import { checkPhone } from "@/lib/phone";
import {
  CREATE_BRANCH_MUTATION,
  UPDATE_BRANCH_MUTATION,
  type Branch,
} from "@/lib/branch-queries";

const EMPTY = { name: "", code: "", phone: "", email: "", city: "", address: "" };

/** Create (branch = null) or edit a branch. */
export function BranchFormDialog({
  open,
  branch,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  branch: Branch | null;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void | Promise<void>;
}) {
  const [form, setForm] = useState(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const editing = branch !== null;

  useEffect(() => {
    if (!open) return;
    setForm(
      branch
        ? {
            name: branch.name,
            code: branch.code,
            phone: branch.phone,
            email: branch.email,
            city: branch.city,
            address: branch.address,
          }
        : EMPTY,
    );
  }, [open, branch]);

  const update = (key: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.phone) {
      const check = checkPhone(form.phone);
      if (!check.ok) {
        toast.error(check.message);
        return;
      }
    }
    setSubmitting(true);
    try {
      const data = await gqlFetch<Record<string, { success: boolean; errors?: { message: string }[] }>>(
        editing ? UPDATE_BRANCH_MUTATION : CREATE_BRANCH_MUTATION,
        { input: editing ? { branchId: branch!.id, ...form } : form },
      );
      const result = editing ? data.updateBranch : data.createBranch;
      if (result.success) {
        toast.success(editing ? "Branch updated." : "Branch created.");
        await onSaved();
        onOpenChange(false);
      } else {
        toast.error(result.errors?.[0]?.message ?? "Could not save the branch.");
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
          <DialogTitle>{editing ? "Edit branch" : "New branch"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2">
              <Label>Branch name</Label>
              <Input value={form.name} onChange={update("name")} placeholder="Westlands" required />
            </div>
            <div>
              <Label>Code</Label>
              <Input
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                placeholder="WLD"
                maxLength={20}
                required
              />
            </div>
          </div>
          <div>
            <Label>Phone (optional)</Label>
            <PhoneInput value={form.phone} onChange={(phone) => setForm((f) => ({ ...f, phone }))} />
          </div>
          <div>
            <Label>Email (optional)</Label>
            <Input type="email" value={form.email} onChange={update("email")} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>City</Label>
              <Input value={form.city} onChange={update("city")} />
            </div>
            <div>
              <Label>Address</Label>
              <Input value={form.address} onChange={update("address")} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

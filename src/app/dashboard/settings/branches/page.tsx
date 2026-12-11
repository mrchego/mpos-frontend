// app/dashboard/settings/branches/page.tsx
"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { MapPin, Phone, Plus, Users } from "lucide-react";

import { useAuth } from "@/components/auth-provider";
import { useBranch } from "@/components/branch-provider";
import { useConfirm } from "@/components/confirm-provider";
import { Loading } from "@/components/loading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { gqlFetch, GraphQLError } from "@/lib/graphql-client";
import {
  BRANCHES_QUERY,
  SET_BRANCH_ACTIVE_MUTATION,
  SET_PRIMARY_BRANCH_MUTATION,
  type BranchUser,
  type BranchWithMembers,
} from "@/lib/branch-queries";
import { BranchFormDialog } from "./branch-form-dialog";
import { BranchMembersDialog } from "./branch-members-dialog";

export default function BranchesPage() {
  const { user } = useAuth();
  if (!user?.hasFounderAccess) {
    return (
      <div className="mx-auto max-w-lg py-16 px-4">
        <p className="text-sm text-muted-foreground">
          Only the company founder or a co-founder can manage branches.
        </p>
      </div>
    );
  }
  return <BranchesManager />;
}

function BranchesManager() {
  const confirm = useConfirm();
  const { refetchBranches } = useBranch();
  const [branches, setBranches] = useState<BranchWithMembers[] | null>(null);
  const [assignable, setAssignable] = useState<BranchUser[]>([]);
  const [formFor, setFormFor] = useState<BranchWithMembers | "new" | null>(null);
  const [membersFor, setMembersFor] = useState<BranchWithMembers | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const d = await gqlFetch<{
        branches: BranchWithMembers[];
        branchAssignableUsers: BranchUser[];
      }>(BRANCHES_QUERY);
      setBranches(d.branches);
      setAssignable(d.branchAssignableUsers);
    } catch (err) {
      toast.error(err instanceof GraphQLError ? err.message : "Could not load branches.");
      setBranches([]);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  // Refresh this page AND the switcher in the navbar.
  const changed = useCallback(async () => {
    await Promise.all([reload(), refetchBranches()]);
  }, [reload, refetchBranches]);

  const run = async (
    id: string,
    mutation: string,
    input: Record<string, unknown>,
    key: "setBranchActive" | "setPrimaryBranch",
    okMessage: string,
  ) => {
    setBusyId(id);
    try {
      const d = await gqlFetch<Record<string, { success: boolean; errors?: { message: string }[] }>>(
        mutation,
        { input },
      );
      if (d[key].success) {
        toast.success(okMessage);
        await changed();
      } else {
        toast.error(d[key].errors?.[0]?.message ?? "Something went wrong.");
      }
    } catch (err) {
      toast.error(err instanceof GraphQLError ? err.message : "Something went wrong.");
    } finally {
      setBusyId(null);
    }
  };

  const toggleActive = async (b: BranchWithMembers) => {
    if (b.isActive) {
      const ok = await confirm({
        title: `Deactivate ${b.name}?`,
        description:
          "Staff will no longer be able to work in this branch. Its data is kept and nothing is deleted. You can activate it again any time.",
        confirmLabel: "Deactivate",
        destructive: true,
      });
      if (!ok) return;
    }
    await run(b.id, SET_BRANCH_ACTIVE_MUTATION, { branchId: b.id, isActive: !b.isActive },
      "setBranchActive", b.isActive ? "Branch deactivated." : "Branch activated.");
  };

  const makePrimary = async (b: BranchWithMembers) => {
    const ok = await confirm({
      title: `Make ${b.name} the primary branch?`,
      description: "The primary branch is where people land by default. No data moves.",
      confirmLabel: "Make primary",
    });
    if (!ok) return;
    await run(b.id, SET_PRIMARY_BRANCH_MUTATION, { branchId: b.id }, "setPrimaryBranch",
      "Primary branch updated.");
  };

  if (branches === null) return <Loading />;

  return (
    <div className="mx-auto max-w-3xl py-12 px-4 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Branches</h1>
          <p className="text-sm text-muted-foreground">
            Each branch keeps its own data. Founders see every branch; staff only see the
            branches you assign them to.
          </p>
        </div>
        <Button onClick={() => setFormFor("new")}>
          <Plus className="mr-1 h-4 w-4" /> New branch
        </Button>
      </div>

      <ul className="space-y-3">
        {branches.map((b) => (
          <li key={b.id} className="rounded-lg border p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{b.name}</span>
              <Badge variant="outline">{b.code}</Badge>
              {b.isPrimary && <Badge>Primary</Badge>}
              {!b.isActive && <Badge variant="secondary">Inactive</Badge>}
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
              {(b.city || b.address) && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {[b.address, b.city].filter(Boolean).join(", ")}
                </span>
              )}
              {b.phone && (
                <span className="flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5" />
                  {b.phone}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Users className="h-3.5 w-3.5" />
                {b.members.length} assigned staff
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => setFormFor(b)}>
                Edit
              </Button>
              <Button size="sm" variant="outline" onClick={() => setMembersFor(b)}>
                Staff access
              </Button>
              {!b.isPrimary && b.isActive && (
                <Button size="sm" variant="outline" disabled={busyId === b.id}
                  onClick={() => makePrimary(b)}>
                  Make primary
                </Button>
              )}
              {!b.isPrimary && (
                <Button size="sm" variant="outline" disabled={busyId === b.id}
                  onClick={() => toggleActive(b)}>
                  {b.isActive ? "Deactivate" : "Activate"}
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>

      <BranchFormDialog
        open={formFor !== null}
        branch={formFor === "new" ? null : formFor}
        onOpenChange={(o) => !o && setFormFor(null)}
        onSaved={changed}
      />
      <BranchMembersDialog
        open={membersFor !== null}
        branch={membersFor}
        users={assignable}
        onOpenChange={(o) => !o && setMembersFor(null)}
        onSaved={changed}
      />
    </div>
  );
}

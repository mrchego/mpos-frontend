"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Building2, KeyRound, Store } from "lucide-react";
import type { UserDetail } from "../type";
import { InfoField, InfoSection } from "./info-grid";

/** Which branches this person can work in, and why. */
export function AccessTab({ user }: { user: UserDetail }) {
  const { branches } = user;
  const scope = user.hasAllBranchAccess
    ? "All branches"
    : branches.length === 0
      ? "No branches assigned"
      : branches.length === 1
        ? "One branch only"
        : `${branches.length} assigned branches`;

  const primary = branches.find((b) => b.isPrimary);

  return (
    <div className="space-y-6">
      {!user.canLogin && (
        <div className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
          This person is a record only (no login), so branch access doesn&apos;t
          apply to them.
        </div>
      )}

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Store className="h-4 w-4 text-muted-foreground" />
            Branch access
          </h3>
          <span className="text-xs text-muted-foreground">
            {branches.length} {branches.length === 1 ? "branch" : "branches"}
          </span>
        </div>

        {branches.length === 0 ? (
          <div className="rounded-md border p-4 text-sm text-muted-foreground">
            {user.canLogin
              ? "No active branch is assigned yet, so they can't work anywhere after signing in."
              : "No branches."}
          </div>
        ) : (
          <div className="space-y-2">
            {branches.map((b) => (
              <div
                key={b.id}
                className="flex items-center gap-3 rounded-md border p-3"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted">
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{b.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {[b.code, b.city].filter(Boolean).join(" · ")}
                  </p>
                </div>
                {b.isPrimary && <Badge variant="secondary">Primary</Badge>}
                <CheckCircle2 className="h-4 w-4 shrink-0 text-green-600" />
              </div>
            ))}
          </div>
        )}
      </section>

      <InfoSection icon={KeyRound} title="Access summary">
        <InfoField label="Branch scope">{scope}</InfoField>
        <InfoField label="Company primary branch">
          {primary ? primary.name : user.hasAllBranchAccess ? "Included" : "Not assigned"}
        </InfoField>
      </InfoSection>

      {!user.hasAllBranchAccess && user.canLogin && (
        <p className="text-xs text-muted-foreground">
          To change which branches they can enter, go to{" "}
          <Link
            href="/dashboard/settings/branches"
            className="underline underline-offset-2"
          >
            Settings → Branches → Staff access
          </Link>
          .
        </p>
      )}
      {user.hasAllBranchAccess && (
        <p className="text-xs text-muted-foreground">
          Founders and co-founders can enter every active branch, so there is
          nothing to assign.
        </p>
      )}
    </div>
  );
}
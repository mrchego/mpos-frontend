"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import type { Branch } from "@/lib/branch-queries";

/**
 * Which branch(es) a new staff member will work in.
 *
 * - One active branch  -> nothing to choose; the backend adds them to it automatically.
 * - Several            -> the founder ticks at least one.
 */
export function BranchPicker({
  branches,
  value,
  onChange,
  disabled,
}: {
  branches: Branch[];
  value: string[];
  onChange: (ids: string[]) => void;
  disabled?: boolean;
}) {
  if (branches.length <= 1) {
    const only = branches[0];
    return (
      <div className="rounded-md border p-3">
        <p className="text-sm font-medium">Branch</p>
        <p className="text-xs text-muted-foreground">
          {only
            ? `They will be added to ${only.name} automatically.`
            : "No active branch available."}
        </p>
      </div>
    );
  }

  const toggle = (id: string, on: boolean) =>
    onChange(on ? [...value, id] : value.filter((v) => v !== id));

  return (
    <div className="rounded-md border p-3">
      <p className="text-sm font-medium">Branch*</p>
      <p className="mb-2 text-xs text-muted-foreground">
        Choose the branch this person will work in. You can change it later under
        Branches → Staff access.
      </p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {branches.map((b) => (
          <div key={b.id} className="flex items-center gap-2">
            <Checkbox
              id={`branch-${b.id}`}
              checked={value.includes(b.id)}
              onCheckedChange={(v) => toggle(b.id, !!v)}
              disabled={disabled}
            />
            <Label htmlFor={`branch-${b.id}`} className="text-sm font-normal">
              {b.name}
              {b.isPrimary && (
                <span className="ml-1 text-xs text-muted-foreground">
                  (primary)
                </span>
              )}
            </Label>
          </div>
        ))}
      </div>
    </div>
  );
}

/** True when the founder still has to pick a branch before sending the invite. */
export const branchChoiceMissing = (branches: Branch[], value: string[]) =>
  branches.length > 1 && value.length === 0;

/** Ids to send: nothing when the backend decides (one branch), else only valid picks. */
export const branchIdsToSend = (branches: Branch[], value: string[]) =>
  branches.length > 1 ? value.filter((id) => branches.some((b) => b.id === id)) : null;
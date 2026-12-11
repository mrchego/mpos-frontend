// components/branch-switcher.tsx
"use client";

import Link from "next/link";
import { Check, ChevronsUpDown, Store } from "lucide-react";

import { useAuth } from "@/components/auth-provider";
import { useBranch } from "@/components/branch-provider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/** Shows the active branch and lets the person switch. Place it in the dashboard navbar. */
export function BranchSwitcher() {
  const { user } = useAuth();
  const { branches, activeBranch, switchBranch } = useBranch();

  if (!activeBranch) return null;

  // One branch and nothing to manage: just show its name, no menu.
  // On phones only the icon shows (the name needs room the navbar doesn't have there);
  // aria-label/title keep the name available to screen readers and on long-press/hover.
  if (branches.length < 2 && !user?.hasFounderAccess) {
    return (
      <span
        className="flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground"
        aria-label={`Branch: ${activeBranch.name}`}
        title={activeBranch.name}
      >
        <Store className="h-4 w-4" />
        <span className="hidden max-w-[7rem] truncate sm:inline lg:max-w-[10rem]">
          {activeBranch.name}
        </span>
      </span>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Branch: ${activeBranch.name}. Switch branch`}
        title={activeBranch.name}
        className="flex min-h-8 shrink-0 items-center gap-1.5 rounded-md border px-2 py-1 text-sm outline-none hover:bg-accent sm:px-2.5"
      >
        <Store className="h-4 w-4" />
        {/* Name appears from `sm` up; phones get the icon + chevron only. */}
        <span className="hidden max-w-[7rem] truncate sm:inline lg:max-w-[10rem]">
          {activeBranch.name}
        </span>
        <ChevronsUpDown className="h-3.5 w-3.5 opacity-60" />
      </DropdownMenuTrigger>
      {/* Never wider than the screen minus a small margin. */}
      <DropdownMenuContent
        align="start"
        className="w-64 max-w-[calc(100vw-1rem)]"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel>Switch branch</DropdownMenuLabel>
          {branches.map((b) => (
            <DropdownMenuItem key={b.id} onClick={() => switchBranch(b.id)}>
              <span className="flex-1 truncate">
                {b.name}
                {b.isPrimary && (
                  <span className="ml-1 text-xs text-muted-foreground">(primary)</span>
                )}
              </span>
              {b.id === activeBranch.id && <Check className="h-4 w-4" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        {user?.hasFounderAccess && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem render={<Link href="/dashboard/settings/branches" />}>
              Manage branches
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
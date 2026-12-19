// components/pos/waiter-tile.tsx
"use client";

import { cn } from "@/lib/utils";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");

export function WaiterTile({
  name,
  selected = false,
  onClick,
}: {
  name: string;
  selected?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl border bg-card p-3 text-center transition",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98]",
        selected ? "border-primary bg-primary/5 ring-2 ring-primary" : "hover:bg-muted",
      )}
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-muted text-base font-semibold">
        {initials(name)}
      </span>
      <span className="w-full truncate text-sm font-medium">{name}</span>
    </button>
  );
}

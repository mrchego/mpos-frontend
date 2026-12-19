// components/pos/pos-shell.tsx
"use client";

import { LockKeyhole, Smartphone, Tablet } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, type ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { POS_IDLE_LOGOUT_MINUTES, POS_PERMISSIONS } from "@/lib/pos/config";
import { cn } from "@/lib/utils";
import { usePosAuth } from "./pos-auth-provider";
import { useIdleLogout } from "./use-idle-logout";

/**
 * The POS screens, in the order a waiter reaches for them. `ready: false` entries are the next
 * build step: they appear here (and in the right permission gate) the moment their page exists.
 */
const NAV = [
  { href: "/pos/sell", label: "Sell", permission: POS_PERMISSIONS.sell, ready: true },
  { href: "/pos/tabs", label: "Tabs", permission: POS_PERMISSIONS.sell, ready: false },
  { href: "/pos/orders", label: "My orders", permission: POS_PERMISSIONS.sell, ready: false },
  { href: "/pos/kitchen", label: "Kitchen", permission: POS_PERMISSIONS.viewKitchen, ready: false },
  { href: "/pos/shift", label: "Shift", permission: POS_PERMISSIONS.manageShift, ready: false },
] as const;

export function PosShell({ children }: { children: ReactNode }) {
  const { session, logout, can } = usePosAuth();
  const router = useRouter();
  const pathname = usePathname();

  const lock = useCallback(async () => {
    await logout();
    router.replace("/pos/login");
  }, [logout, router]);
  useIdleLogout(POS_IDLE_LOGOUT_MINUTES, lock);

  if (!session) return null;
  const ModeIcon = session.mode === "station" ? Tablet : Smartphone;
  const links = NAV.filter((n) => n.ready && can(n.permission));

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="flex items-center gap-3 border-b px-4 py-2">
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{session.branchName}</p>
          <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
            <ModeIcon className="size-3.5" />
            {session.deviceName}
          </p>
        </div>
        <div className="hidden text-right sm:block">
          <p className="text-sm font-medium">{session.displayName}</p>
          {session.mode === "station" && <Badge variant="secondary">Shared terminal</Badge>}
        </div>
        <Button variant="outline" size="lg" onClick={lock} className="h-12 gap-2">
          <LockKeyhole className="size-4" />
          Lock
        </Button>
      </header>

      {links.length > 1 && (
        <nav className="flex gap-1 overflow-x-auto border-b px-2 py-1.5" aria-label="Point of sale">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "shrink-0 rounded-xl px-4 py-3 text-base font-medium",
                pathname === l.href ? "bg-primary text-primary-foreground" : "hover:bg-muted",
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>
      )}

      <main className="flex-1 p-4">{children}</main>
    </div>
  );
}

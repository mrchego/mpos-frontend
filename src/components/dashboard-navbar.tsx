// components/dashboard-navbar.tsx
"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import { useCompany } from "@/components/company-provider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { ModeToggle } from "./mode-toggle";
import { resolveMediaUrl } from "@/lib/media";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { CompanyClock } from "./company-clock";
import { BranchSwitcher } from "@/components/branch-switcher";
import { NotificationBell } from "./notification-bell";

export function DashboardNavbar() {
  const { user, logout } = useAuth();
  const { company } = useCompany();

  return (
    // One row at every width. Tighter padding/gaps on phones; the pieces below shrink or
    // drop detail (see each component) instead of wrapping onto a second line.
    <header className="flex h-14 items-center justify-between gap-2 border-b px-3 sm:gap-4 sm:px-6">
      {/*
        Left side. `min-w-0` lets this group shrink below its content width, and the company
        name is the only item allowed to shrink (it truncates with "…"), so when space runs out
        the name gives way first and the clock, branch switcher and buttons stay intact.
      */}
      <div className="flex min-w-0 items-center gap-2">
        <SidebarTrigger className="shrink-0" />
        <Link
          href="/dashboard"
          className="min-w-0 truncate text-sm font-semibold"
        >
          {company?.name ?? "Dashboard"}
        </Link>
        <CompanyClock />
        <BranchSwitcher />
      </div>

      {/* Right side never shrinks, so the theme toggle and avatar are always reachable. */}
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <NotificationBell />
        <ModeToggle />
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Account menu"
            className="flex items-center gap-2 rounded-full outline-none"
          >
            <Avatar className="h-8 w-8">
              <AvatarImage
                src={resolveMediaUrl(user?.avatar?.url)}
                alt={user?.fullName || user?.email || "User"}
              />
              <AvatarFallback>
                {(user?.firstName || user?.email || "U")
                  .slice(0, 1)
                  .toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          {/* Never wider than the screen minus a small margin. */}
          <DropdownMenuContent
            align="end"
            className="w-56 max-w-[calc(100vw-1rem)]"
          >
            {/* truncate: a long name or email must not stretch the menu */}
            <div className="truncate px-2 py-1.5 font-medium">
              {user?.fullName || "Your account"}
            </div>
            <div className="truncate px-2 pb-2 text-xs text-muted-foreground">
              {user?.email}
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              render={<Link href="/dashboard/settings/profile" />}
            >
              Profile settings
            </DropdownMenuItem>
            <DropdownMenuItem
              render={<Link href="/dashboard/settings/change-password" />}
            >
              Change password
            </DropdownMenuItem>
            {user?.hasFounderAccess && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  render={<Link href="/dashboard/settings/company" />}
                >
                  Company settings
                </DropdownMenuItem>
              </>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => logout()}>
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
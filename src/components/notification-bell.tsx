"use client";

import Link from "next/link";
import { useQuery } from "@apollo/client/react";
import { Bell } from "lucide-react";

import { NOTIFICATIONS_QUERY } from "@/app/dashboard/notifications/query";
import type { NotificationsData } from "@/app/dashboard/notifications/type";
import { useAuth } from "@/components/auth-provider";
import { toDocument } from "@/lib/apollo/documents";

const DOC = toDocument(NOTIFICATIONS_QUERY);

export function NotificationBell() {
  const { hasPermission } = useAuth();
  const canView = hasPermission("notifications.view_notification");
  const { data } = useQuery<NotificationsData>(DOC, {
    variables: { limit: 1, offset: 0 },
    skip: !canView,
    pollInterval: 60_000,
  });
  if (!canView) return null;
  const unread = data?.notifications.unreadCount ?? 0;

  return (
    <Link href="/dashboard/notifications" aria-label={`Notifications, ${unread} unread`} className="relative p-2">
      <Bell className="size-5" />
      {unread > 0 && (
        <span className="absolute right-0 top-0 rounded-full bg-destructive px-1 text-[10px] text-white">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </Link>
  );
}

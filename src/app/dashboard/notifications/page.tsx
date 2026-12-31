"use client";

// app/dashboard/notifications/page.tsx
import { useState } from "react";
import Link from "next/link";
import { useApolloClient, useQuery } from "@apollo/client/react";


import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { toDocument } from "@/lib/apollo/documents";
import { gqlFetch, toGraphQLError } from "@/lib/graphql-client";

import { MARK_READ, NOTIFICATIONS_QUERY } from "./query";
import type { NotificationsData } from "./type";
import { toast } from "react-toastify";

const DOC = toDocument(NOTIFICATIONS_QUERY);
const PAGE = 20;

export default function NotificationsPage() {
  const { hasPermission } = useAuth();
  const canView = hasPermission("notifications.view_notification");
  const [offset, setOffset] = useState(0);
  const client = useApolloClient();
  const { data, loading, error } = useQuery<NotificationsData>(DOC, {
    variables: { limit: PAGE, offset },
    skip: !canView,
    fetchPolicy: "cache-and-network",
  });

  if (!canView) return <p>You don’t have permission to view notifications.</p>;
  const page = data?.notifications;

  const markRead = async (notificationId?: string) => {
    try {
      await gqlFetch(MARK_READ, { input: { notificationId } });
      await client.refetchQueries({ include: [DOC] });
    } catch (e) {
      toast.error(toGraphQLError(e).message);
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Notifications</h1>
        <Button variant="outline" disabled={!page?.unreadCount} onClick={() => markRead()}>Mark all read</Button>
      </div>
      {error && <p className="text-destructive">{error.message}</p>}
      {loading && !page && <p>Loading…</p>}
      {page?.items.length === 0 && <p className="text-muted-foreground">Nothing needs your attention.</p>}
      <ul className="space-y-2">
        {page?.items.map((n) => (
          <li key={n.id} className={`flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between ${n.isRead ? "opacity-60" : ""}`}>
            <div className="min-w-0">
              <Link href={n.href} className="font-medium hover:underline" onClick={() => markRead(n.id)}>{n.title}</Link>
              <p className="break-words text-sm text-muted-foreground">{n.body}</p>
            </div>
            {!n.isRead && <Button size="sm" variant="ghost" onClick={() => markRead(n.id)}>Mark read</Button>}
          </li>
        ))}
      </ul>
      {!!page && page.totalCount > PAGE && (
        <div className="flex justify-between">
          <Button variant="outline" disabled={offset === 0} onClick={() => setOffset(offset - PAGE)}>Previous</Button>
          <Button variant="outline" disabled={offset + PAGE >= page.totalCount} onClick={() => setOffset(offset + PAGE)}>Next</Button>
        </div>
      )}
    </div>
  );
}

"use client";

import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { resolveMediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";

export type AvatarUser = {
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  fullName?: string | null;
  avatar?: { url: string; name: string } | null;
};

/** "JD" for John Doe, "JO" for a lone "john", falls back to the email. */
export function userInitials(u: AvatarUser): string {
  const first = u.firstName?.trim();
  const last = u.lastName?.trim();
  if (first && last) return (first[0] + last[0]).toUpperCase();
  const base = first || u.fullName?.trim() || u.email;
  return base.slice(0, 2).toUpperCase();
}

/**
 * The user's uploaded picture when there is one; otherwise their initials.
 * (AvatarFallback also shows if the image URL fails to load.)
 */
export function UserAvatar({
  user,
  className,
}: {
  user: AvatarUser;
  className?: string;
}) {
  return (
    <Avatar className={cn("h-8 w-8 shrink-0", className)}>
      <AvatarImage
        src={resolveMediaUrl(user.avatar?.url)}
        alt={user.fullName || user.email}
      />
      <AvatarFallback className="text-xs font-medium">
        {userInitials(user)}
      </AvatarFallback>
    </Avatar>
  );
}
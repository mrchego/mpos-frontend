import { Badge } from "@/components/ui/badge";
import type { ManagedUser } from "./type";

type BadgeUser = Pick<
  ManagedUser,
  "isFounder" | "isCofounder" | "isActive" | "isLocked" | "canLogin"
>;

// Same rules as the Status / Role columns in columns.tsx.
export function UserStatusBadge({ user }: { user: BadgeUser }) {
  const isDeleted = !user.isActive && !user.canLogin;
  if (isDeleted)
    return (
      <Badge className="bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300">
        Deleted
      </Badge>
    );
  if (user.isLocked)
    return (
      <Badge className="bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300">
        Locked
      </Badge>
    );
  return (
    <Badge
      className={
        user.isActive
          ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
          : "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300"
      }
    >
      {user.isActive ? "Active" : "Inactive"}
    </Badge>
  );
}

export function UserLevelBadge({ user }: { user: BadgeUser }) {
  if (user.isFounder)
    return (
      <Badge className="bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300">
        Founder
      </Badge>
    );
  if (user.isCofounder)
    return (
      <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300">
        Co-founder
      </Badge>
    );
  return <Badge variant="outline">Staff</Badge>;
}
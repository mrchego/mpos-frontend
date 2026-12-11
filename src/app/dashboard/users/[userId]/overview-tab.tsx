"use client";

import { Badge } from "@/components/ui/badge";
import { Briefcase, Clock, Mail, Phone, ShieldCheck, User as UserIcon } from "lucide-react";
import { useCompanyTime } from "@/lib/use-company-time";
import type { UserDetail } from "../type";
import { UserAvatar } from "../user-avatar";
import { UserLevelBadge, UserStatusBadge } from "../user-badges";
import { InfoField, InfoSection } from "./info-grid";

const yesNo = (v: boolean) => (v ? "Yes" : "No");

/** Everything we know about the person, avatar included. */
export function OverviewTab({ user }: { user: UserDetail }) {
  const { formatDateTime } = useCompanyTime();
  const when = (v: string | null | undefined, never = "Never") =>
    v ? formatDateTime(v) : never;

  const roleNames = user.roles.map((r) => r.name);

  return (
    <div className="space-y-6">
      {/* identity card */}
      <div className="flex flex-col gap-4 rounded-md border p-4 sm:flex-row sm:items-center">
        <UserAvatar user={user} className="h-20 w-20 text-xl" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-semibold">
            {user.fullName || user.email}
          </p>
          <p className="truncate text-sm text-muted-foreground">{user.email}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <UserLevelBadge user={user} />
            <UserStatusBadge user={user} />
            {roleNames.map((n) => (
              <Badge key={n} variant="secondary">
                {n}
              </Badge>
            ))}
          </div>
        </div>
      </div>

      <InfoSection icon={UserIcon} title="Personal information">
        <InfoField label="First name">{user.firstName}</InfoField>
        <InfoField label="Last name">{user.lastName}</InfoField>
        <InfoField label="Email">
          <span className="inline-flex flex-wrap items-center gap-2">
            <Mail className="h-3.5 w-3.5 text-muted-foreground" />
            {user.email}
            <Badge variant={user.isEmailVerified ? "secondary" : "outline"}>
              {user.isEmailVerified ? "Verified" : "Not verified"}
            </Badge>
          </span>
        </InfoField>
        <InfoField label="Phone">
          {user.phone ? (
            <span className="inline-flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 text-muted-foreground" />
              {user.phone}
            </span>
          ) : null}
        </InfoField>
      </InfoSection>

      <InfoSection icon={Briefcase} title="Work information">
        <InfoField label="Access level">
          {user.isFounder ? "Founder" : user.isCofounder ? "Co-founder" : "Staff"}
        </InfoField>
        <InfoField label="Role">
          {user.hasFounderAccess
            ? "Full access (founder level)"
            : roleNames.length
              ? roleNames.join(", ")
              : "No role"}
        </InfoField>
        <InfoField label="Company">{user.company?.name}</InfoField>
        <InfoField label="Login access">
          {user.canLogin ? "Can sign in" : "Record only (no login)"}
        </InfoField>
        <InfoField label="Custom permissions">
          {user.hasFounderAccess ? "Not applicable" : yesNo(user.hasCustomPermissions)}
        </InfoField>
      </InfoSection>

      <InfoSection icon={ShieldCheck} title="Account information">
        <InfoField label="Account status">
          <UserStatusBadge user={user} />
        </InfoField>
        <InfoField label="Password reset required">
          {yesNo(user.passwordResetRequired)}
        </InfoField>
        <InfoField label="Failed login attempts">
          {String(user.failedLoginAttempts)}
        </InfoField>
        {user.isLocked && (
          <InfoField label="Locked until">{when(user.lockedUntil, "—")}</InfoField>
        )}
        <InfoField label="Last login">{when(user.lastLogin)}</InfoField>
        <InfoField label="Last password change">
          {when(user.lastPasswordChange)}
        </InfoField>
      </InfoSection>

      <InfoSection icon={Clock} title="Timeline">
        <InfoField label="Joined">{when(user.dateJoined, "—")}</InfoField>
        <InfoField label="Record created">{when(user.createdAt, "—")}</InfoField>
        <InfoField label="Last updated">{when(user.updatedAt, "—")}</InfoField>
      </InfoSection>
    </div>
  );
}
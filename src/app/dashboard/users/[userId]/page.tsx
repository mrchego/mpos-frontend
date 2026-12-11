"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@apollo/client/react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RequireSuperuser } from "@/components/require-superuser";
import { Loading } from "@/components/loading";
import { toGraphQLError } from "@/lib/graphql-client";
import { toDocument } from "@/lib/apollo/documents";
import { EFFECTIVE_PERMISSIONS_QUERY } from "@/lib/queries";
import { PERMISSIONS_QUERY, ROLES_QUERY } from "../../roles/query";
import type { Permission, Role } from "../../roles/type";
// The same dialog the Staff page uses for "Edit role & permissions".
import { EditStaffAccessDialog } from "../../staff/edit-staff-access-dialog";
import { USER_DETAIL_QUERY } from "../query";
import type { UserDetail } from "../type";
import { UserAvatar } from "../user-avatar";
import { UserLevelBadge, UserStatusBadge } from "../user-badges";
import { AccessTab } from "./access-tab";
import { OverviewTab } from "./overview-tab";
import { PermissionsTab } from "./permissions-tab";

// Parsed once at module load: stable references keep useQuery from re-running every render.
const USER_DETAIL_DOC = toDocument(USER_DETAIL_QUERY);
const ROLES_DOC = toDocument(ROLES_QUERY);
const PERMISSIONS_DOC = toDocument(PERMISSIONS_QUERY);
const EFFECTIVE_PERMISSIONS_DOC = toDocument(EFFECTIVE_PERMISSIONS_QUERY);

export default function UserDetailPage() {
  return (
    <RequireSuperuser>
      <UserDetailContent />
    </RequireSuperuser>
  );
}

function UserDetailContent() {
  const { userId } = useParams<{ userId: string }>();
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);

  const {
    data,
    error,
    loading: userLoading,
    refetch: refetchUser,
  } = useQuery<{ user: UserDetail | null }>(USER_DETAIL_DOC, {
    variables: { userId },
    skip: !userId,
  });
  const user = data?.user ?? null;
  // Only "loading" while there is nothing to show yet (cached data renders immediately).
  const isLoading = userLoading && !data;

  // Roles + the full permission list: needed for the permissions tab and the edit dialog.
  // Two small queries that run in parallel; cached, so reopening a user page is instant.
  const { data: rolesData } = useQuery<{ roles: Role[] }>(ROLES_DOC);
  const { data: permissionsData } = useQuery<{ permissions: Permission[] }>(PERMISSIONS_DOC);
  const catalog = useMemo(
    () =>
      rolesData && permissionsData
        ? { roles: rolesData.roles, permissions: permissionsData.permissions }
        : undefined,
    [rolesData, permissionsData],
  );

  // What this person can actually do right now (role + their own changes).
  // Founders/co-founders skip this: they always have everything.
  const needsEffective = !!user && !user.hasFounderAccess;
  const {
    data: effective,
    loading: effectiveFetching,
    refetch: refetchEffective,
  } = useQuery<{ effectivePermissions: { codenames: string[] } }>(EFFECTIVE_PERMISSIONS_DOC, {
    variables: { userId },
    skip: !needsEffective,
  });
  const effectiveLoading = effectiveFetching && !effective;

  if (isLoading) return <Loading />;

  if (error || !user) {
    return (
      <div className="space-y-4 p-8">
        <p className="text-sm text-red-600">
          {error ? toGraphQLError(error).message : "User not found."}
        </p>
        <Button variant="outline" onClick={() => router.push("/dashboard/users")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to users
        </Button>
      </div>
    );
  }

  // Same rule as the Staff page row action: founders always have full access, and the
  // backend refuses people without login access.
  const canEditAccess = !user.hasFounderAccess && user.canLogin;
  const editHint = user.hasFounderAccess
    ? "Founders and co-founders always have full access."
    : !user.canLogin
      ? "This person has no login access. Give them login access on the Staff page first."
      : undefined;

  return (
    <div>
      {/* header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0"
            onClick={() => router.push("/dashboard/users")}
          >
            <span className="sr-only">Back to users</span>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <UserAvatar user={user} className="h-12 w-12 text-base" />
          <div className="min-w-0">
            <h1 className="truncate text-xl font-semibold">
              {user.fullName || user.email}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span className="truncate">{user.email}</span>
              <UserLevelBadge user={user} />
              <UserStatusBadge user={user} />
            </div>
          </div>
        </div>

        <Button
          onClick={() => setEditOpen(true)}
          disabled={!canEditAccess || !catalog}
          title={editHint}
          className="w-full sm:w-auto"
        >
          <ShieldCheck className="mr-2 h-4 w-4" />
          Edit staff role &amp; permissions
        </Button>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <div className="overflow-x-auto">
          <TabsList className="w-max min-w-full sm:w-auto">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="access">Access &amp; Branches</TabsTrigger>
            <TabsTrigger value="permissions">Permissions</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="overview" className="mt-4">
          <OverviewTab user={user} />
        </TabsContent>

        <TabsContent value="access" className="mt-4">
          <AccessTab user={user} />
        </TabsContent>

        <TabsContent value="permissions" className="mt-4">
          <PermissionsTab
            user={user}
            permissions={catalog?.permissions}
            codenames={effective?.effectivePermissions.codenames}
            loading={!catalog || (!user.hasFounderAccess && effectiveLoading)}
          />
        </TabsContent>
      </Tabs>

      {catalog && (
        <EditStaffAccessDialog
          target={user}
          roles={catalog.roles}
          permissions={catalog.permissions}
          open={editOpen}
          onOpenChange={setEditOpen}
          onSaved={() => {
            // role + permissions changed: refresh the header/overview and the permissions tab
            refetchUser().catch(() => undefined);
            if (needsEffective) refetchEffective().catch(() => undefined);
          }}
        />
      )}
    </div>
  );
}
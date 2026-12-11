"use client";
import { useEffect, useRef, useState } from "react";
import type { PaginationState } from "@tanstack/react-table";
import { useAuth } from "@/components/auth-provider";
import { RequireSuperuser } from "@/components/require-superuser";
import { gqlFetch, GraphQLError } from "@/lib/graphql-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { PromoteStaffDialog } from "@/app/dashboard/staff/promote-staff-dialog";

import {
  ROLES_QUERY,
  USERS_QUERY,
  STAFF_MEMBERS_QUERY,
  INVITATIONS_QUERY,
} from "./query";
import type { Permission, Role } from "../roles/type";
import {
  AccessPicker,
  EMPTY_ACCESS,
  hasAccess,
  type AccessValue,
} from "./access-picker";
import { INVITE_STAFF_MUTATION } from "./mutation";

import { StaffMembersTable } from "./staff-members-table";
import { InvitationsTable } from "./invitations-table";
import { ManagedUser, UserConnection } from "../users/type";
import {
  Invitation,
  InvitationConnection,
  StaffMember,
  StaffMemberConnection,
} from "./type";
import { toast } from "react-toastify";
import { Loading } from "@/components/loading";
import { PERMISSIONS_QUERY } from "../roles/query";
import { ServerPagination } from "@/components/server-pagination";
import { useBranch } from "@/components/branch-provider";
import {
  BranchPicker,
  branchChoiceMissing,
  branchIdsToSend,
} from "./branch-picker";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Field } from "@/components/form-field";
import { emailField, optionalText, requiredText } from "@/lib/forms/schemas";

const inviteSchema = z.object({
  email: emailField(),
  firstName: requiredText("First name", 100),
  lastName: optionalText(100),
  canLogin: z.boolean(),
});
type InviteValues = z.infer<typeof inviteSchema>;
const INVITE_DEFAULTS: InviteValues = { email: "", firstName: "", lastName: "", canLogin: true };

export default function StaffPage() {
  return (
    <RequireSuperuser>
      <StaffPageContent />
    </RequireSuperuser>
  );
}

function StaffPageContent() {
  const { user } = useAuth();

  const [roles, setRoles] = useState<Role[]>([]);
  const [members, setMembers] = useState<StaffMember[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(true);
  const [invitationFilter, setInvitationFilter] = useState<
    "all" | "pending" | "accepted"
  >("pending");
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loadingInvitations, setLoadingInvitations] = useState(true);
  const [recordsOnly, setRecordsOnly] = useState<ManagedUser[]>([]);
  const [loadingRecordsOnly, setLoadingRecordsOnly] = useState(true);
  const [invitationsPage, setInvitationsPage] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  const [invitationsTotal, setInvitationsTotal] = useState(0);
  const [membersPage, setMembersPage] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  const [membersTotal, setMembersTotal] = useState(0);

  const [recordsPage, setRecordsPage] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  const [recordsTotal, setRecordsTotal] = useState(0);

  // Request counters prevent older requests from overwriting newer results.
  const membersReq = useRef(0);
  const recordsReq = useRef(0);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [access, setAccess] = useState<AccessValue>(EMPTY_ACCESS);
  const { branches } = useBranch();
  const [branchIds, setBranchIds] = useState<string[]>([]);

  const [open, setOpen] = useState(false);

const {
  register,
  control,
  handleSubmit,
  reset,
  watch,
  formState: { errors, isSubmitting: submitting },
} = useForm<InviteValues>({
  resolver: zodResolver(inviteSchema),
  defaultValues: INVITE_DEFAULTS,
});

const canLogin = watch("canLogin");
const form = watch();

const [success, setSuccess] = useState<string | null>(null);

  const showError = (err: unknown) =>
    toast.error(
      err instanceof GraphQLError ? err.message : "Something went wrong.",
    );

  const loadRoles = async () => {
    try {
      const res = await gqlFetch<{ roles: Role[] }>(ROLES_QUERY);
      setRoles(res.roles);
    } catch (err) {
      showError(err);
    }
  };

  const loadPermissions = async () => {
    try {
      const res = await gqlFetch<{ permissions: Permission[] }>(
        PERMISSIONS_QUERY,
      );

      setPermissions(res.permissions);
    } catch (err) {
      showError(err);
    }
  };

  const STAFF_TAB_PAGE_SIZE = 100;

  const loadMembers = async () => {
    const id = ++membersReq.current;

    setLoadingMembers(true);

    try {
      const res = await gqlFetch<{
        staffMembers: StaffMemberConnection;
      }>(STAFF_MEMBERS_QUERY, {
        limit: membersPage.pageSize,
        offset: membersPage.pageIndex * membersPage.pageSize,
      });

      // Ignore responses from older requests.
      if (id !== membersReq.current) return;

      const last = Math.max(
        0,
        Math.ceil(res.staffMembers.totalCount / membersPage.pageSize) - 1,
      );

      // Handle cases where the current page no longer exists.
      // Example: the last member on the last page was deleted.
      if (membersPage.pageIndex > last) {
        setMembersPage((p) => ({
          ...p,
          pageIndex: last,
        }));

        return;
      }

      setMembers(res.staffMembers.items);
      setMembersTotal(res.staffMembers.totalCount);
    } catch (err) {
      showError(err);
    } finally {
      if (id === membersReq.current) {
        setLoadingMembers(false);
      }
    }
  };

  const loadInvitations = async (filter = invitationFilter) => {
    setLoadingInvitations(true);

    try {
      const used = filter === "all" ? undefined : filter === "accepted";

      const res = await gqlFetch<{
        invitations: InvitationConnection;
      }>(INVITATIONS_QUERY, {
        used,
        limit: invitationsPage.pageSize,
        offset: invitationsPage.pageIndex * invitationsPage.pageSize,
      });

      setInvitations(res.invitations.items);
      setInvitationsTotal(res.invitations.totalCount);
    } catch (err) {
      showError(err);
    } finally {
      setLoadingInvitations(false);
    }
  };

  const loadRecordsOnly = async () => {
    const id = ++recordsReq.current;

    setLoadingRecordsOnly(true);

    try {
      const res = await gqlFetch<{
        users: UserConnection;
      }>(USERS_QUERY, {
        canLogin: false,
        limit: recordsPage.pageSize,
        offset: recordsPage.pageIndex * recordsPage.pageSize,
      });

      // Ignore outdated requests.
      if (id !== recordsReq.current) return;

      const last = Math.max(
        0,
        Math.ceil(res.users.totalCount / recordsPage.pageSize) - 1,
      );

      // Return to the last available page if records were deleted.
      if (recordsPage.pageIndex > last) {
        setRecordsPage((p) => ({
          ...p,
          pageIndex: last,
        }));

        return;
      }

      setRecordsOnly(res.users.items);
      setRecordsTotal(res.users.totalCount);
    } catch (err) {
      showError(err);
    } finally {
      if (id === recordsReq.current) {
        setLoadingRecordsOnly(false);
      }
    }
  };

  useEffect(() => {
    loadRoles();
    loadPermissions();
    loadInvitations();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadMembers();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [membersPage]);

  useEffect(() => {
    loadRecordsOnly();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recordsPage]);

  useEffect(() => {
    loadInvitations();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invitationsPage]);



  const refreshAfterInvite = async (canLogin: boolean) => {
    if (canLogin) {
      await loadInvitations();
    } else {
      await loadRecordsOnly();
    }
  };

  const handleInvite = handleSubmit(async (values) => {
  try {
    const data = await gqlFetch<{
      inviteStaff: {
        success: boolean;
        invitation: any;
        errors: any[];
      };
    }>(INVITE_STAFF_MUTATION, {
      email: values.email,
      firstName: values.firstName,
      lastName: values.lastName,
      canLogin: values.canLogin,
      roleId: values.canLogin ? access.roleId : null,
      permissionCodenames: values.canLogin
        ? Array.from(access.codenames)
        : null,
      branchIds: values.canLogin
        ? branchIdsToSend(branches, branchIds)
        : null,
    });

    if (data.inviteStaff.success) {
      toast.success(
        values.canLogin
          ? `Invitation sent to ${values.email}.`
          : `${values.firstName} ${values.lastName} added as a staff record (no system login).`,
      );

      setOpen(false);

      await refreshAfterInvite(values.canLogin);

      reset(INVITE_DEFAULTS);
      setAccess(EMPTY_ACCESS);
      setBranchIds([]);
    } else {
      toast.error(
        data.inviteStaff.errors?.[0]?.message ?? "Failed to add staff.",
      );
    }
  } catch (err) {
    showError(err);
  }
});
  if (!user) return null;

  const missing = [
    !form.firstName && "first name",
    !form.email && "email",
    form.canLogin && !hasAccess(access) && "a role or at least one permission",
    form.canLogin && branchChoiceMissing(branches, branchIds) && "a branch",       // NEW
  ].filter(Boolean) as string[];

  return (
    <div>
      {/* stacks on mobile, "Add Staff" no longer competes with the heading
          for horizontal space on a phone */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
        <div>
          <h1 className="text-2xl font-semibold">Staff</h1>
          <p className="text-sm text-muted-foreground">
            "Manage staff members, roles, and access."
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button className="w-full sm:w-auto" />}>
            Add Staff
          </DialogTrigger>
          <DialogContent className="w-[calc(100%-2rem)] sm:max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add Staff</DialogTitle>
            </DialogHeader>
            {/* single column on mobile, two columns from sm up */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
  <Field
    label="First Name*"
    htmlFor="inv-first"
    error={errors.firstName?.message}
  >
    <Input
      id="inv-first"
      {...register("firstName")}
    />
  </Field>

  <Field
    label="Last Name"
    htmlFor="inv-last"
    error={errors.lastName?.message}
  >
    <Input
      id="inv-last"
      {...register("lastName")}
    />
  </Field>

  <Field
    label="Email*"
    htmlFor="inv-email"
    error={errors.email?.message}
    className="col-span-1 sm:col-span-2"
  >
    <Input
      id="inv-email"
      type="email"
      {...register("email")}
    />
  </Field>

  <Controller
    control={control}
    name="canLogin"
    render={({ field }) => (
      <div className="col-span-1 sm:col-span-2 flex items-start sm:items-center gap-2 rounded-md border p-3">
        <Checkbox
          className="mt-0.5 sm:mt-0"
          checked={field.value}
          onCheckedChange={(v) => {
            const on = !!v;

            field.onChange(on);

            if (!on) {
              setAccess(EMPTY_ACCESS);
              setBranchIds([]);
            }
          }}
        />

        <div>
          <p className="text-sm font-medium">
            Can log in and operate the system
          </p>

          <p className="text-xs text-muted-foreground">
            Uncheck this to add them as a staff record only — e.g. for
            HR tracking, without giving them any system access.
          </p>
        </div>
      </div>
    )}
  />

  {canLogin && (
    <div className="col-span-1 sm:col-span-2">
      <AccessPicker
        roles={roles}
        permissions={permissions}
        value={access}
        onChange={setAccess}
        disabled={submitting}
      />

      <BranchPicker
        branches={branches}
        value={branchIds}
        onChange={setBranchIds}
        disabled={submitting}
      />
    </div>
  )}
</div>
            {missing.length > 0 && (
              <p className="text-xs text-muted-foreground">
                Still needed: {missing.join(", ")}.
              </p>
            )}
            <DialogFooter className="flex-col-reverse sm:flex-row gap-2">
              <Button
                variant="outline"
                onClick={() => setOpen(false)}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                onClick={handleInvite}
                disabled={
                  submitting ||
                  !form.email ||
                  !form.firstName ||
                  (form.canLogin && !hasAccess(access)) ||
                  (form.canLogin && branchChoiceMissing(branches, branchIds))      // NEW
                }
                className="w-full sm:w-auto"
              >
                {submitting
                  ? "Saving…"
                  : form.canLogin
                    ? "Send Invite"
                    : "Add Staff Record"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      {success && <p className="text-sm text-green-600 mb-4">{success}</p>}

      <Tabs defaultValue="members" className="w-full">
        {/* horizontal scroll instead of wrap/shrink — three tab labels
            wrapping mid-word looks worse than a swipeable strip */}
        <div className="overflow-x-auto">
          <TabsList className="w-max min-w-full sm:w-auto">
            <TabsTrigger value="members">Staff Members</TabsTrigger>
            <TabsTrigger value="invitations">Invitations</TabsTrigger>
            <TabsTrigger value="records">Records Only</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="members" className="mt-4">
          <StaffMembersTable
            members={members}
            isLoading={loadingMembers}
            currentUserId={user.id}
            roles={roles}
            permissions={permissions}
            onRefresh={loadMembers}
          />
          {membersTotal > 0 && (
            <ServerPagination
              pagination={membersPage}
              totalCount={membersTotal}
              onPaginationChange={setMembersPage}
            />
          )}
        </TabsContent>

        <TabsContent value="invitations" className="mt-4">
          <div className="flex gap-1 mb-3 flex-wrap">
            {(["pending", "accepted", "all"] as const).map((v) => (
              <Button
                key={v}
                size="sm"
                variant={invitationFilter === v ? "default" : "outline"}
                onClick={() => {
                  setInvitationFilter(v);
                  setInvitationsPage((p) => ({
                    ...p,
                    pageIndex: 0,
                  }));

                  loadInvitations(v);
                }}
              >
                {v[0].toUpperCase() + v.slice(1)}
              </Button>
            ))}
          </div>

          <InvitationsTable
            invitations={invitations}
            isLoading={loadingInvitations}
            onRefresh={() => loadInvitations()}
          />

          <ServerPagination
            pagination={invitationsPage}
            totalCount={invitationsTotal}
            onPaginationChange={setInvitationsPage}
          />
        </TabsContent>

        <TabsContent value="records" className="mt-4">
          {loadingRecordsOnly ? (
            <Loading variant="inline" size="sm" className="py-12" />
          ) : recordsOnly.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Everyone with a staff record can already log in.
            </p>
          ) : (
            <>
              <div className="grid gap-3">
                {recordsOnly.map((u) => (
                  <div
                    key={u.id}
                    className="rounded-md border p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="font-medium truncate">
                        {u.fullName || u.email}
                      </p>

                      <p className="text-xs text-muted-foreground truncate">
                        {u.email}
                      </p>
                    </div>

                    <PromoteStaffDialog
                      userId={u.id}
                      roles={roles}
                      permissions={permissions}
                      onDone={loadRecordsOnly}
                    />
                  </div>
                ))}
              </div>

              <ServerPagination
                pagination={recordsPage}
                totalCount={recordsTotal}
                onPaginationChange={setRecordsPage}
              />
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

//   const loadRoles = () =>
//     gqlFetch<{ roles: Role[] }>(ROLES_QUERY).then((res) => setRoles(res.roles));

//   4. Understand .then((res) => setRoles(res.roles))
// Now we reach the second half:
// .then((res) => setRoles(res.roles))

// This is where the code handles the result of the request.

// To understand it, we need two concepts: Promises and callbacks.
// A. Why do we use .then()?
// Requests to a backend take time.

// Your application sends a request, the server processes it, and the response comes back later. JavaScript doesn't normally stop all other work while waiting for that response.

// A Promise represents the eventual outcome of an asynchronous operation.

// A simplified example:
// fetch("/api/roles").then((response) => {
//   console.log("The response has arrived");
// });

// The callback passed to .then() runs when the Promise fulfills.

// In your code:
// gqlFetch<{ roles: Role[] }>(ROLES_QUERY)
//   .then(...)

// the intention is to run the callback after gqlFetch successfully produces its result.

// This assumes gqlFetch returns a Promise, as its use of .then() indicates it is expected to do.
// B. What is res?
// .then((res) => ...)

// res is a parameter of the callback.

// It represents the value produced by the successful request.

// The name res is short for response or result.

// You could rename it without changing the intended behavior:
// .then((result) => setRoles(result.roles))

// The name is arbitrary. What matters is the value it receives.

// Because the generic specifies:
// { roles: Role[] }

// TypeScript can understand that res is expected to have a roles property containing an array of roles.

// For example:
// res = {
//   roles: [
//     { id: "1", name: "Admin" },
//     { id: "2", name: "Editor" }
//   ]
// };

// C. What does res.roles mean?
// res.roles

// This accesses the roles property of the response object.

// Consider:
// const res = {
//   roles: [
//     { id: "1", name: "Admin" },
//     { id: "2", name: "Editor" }
//   ]
// };

// Then:
// res.roles

// returns just the array:
// [
//   { id: "1", name: "Admin" },
//   { id: "2", name: "Editor" }
// ]

// Why do we access res.roles rather than use res directly?

// Because res represents the whole response object, while the component's role state presumably needs only the array inside its roles property.

// 5. What does setRoles(res.roles) do?
// setRoles(res.roles)

// This is a React state update.

// Somewhere in the component, you might find code like:
// const [roles, setRoles] = useState<Role[]>([]);

// This is an example of the state declaration that would fit your function; we would need to inspect the actual component to confirm it.

// Let's break it down:
// Expression	Meaning
// useState<Role[]>([])	Creates state intended to hold an array of roles, initially empty
// roles	The current array stored in state
// setRoles	The setter used to request an update to that state
// setRoles(res.roles)	Supplies the newly fetched array as the next state value
// Suppose the initial state is:
// roles = [];

// The backend returns:
// res.roles = [
//   { id: "1", name: "Admin" },
//   { id: "2", name: "Editor" }
// ];

// Then the code calls:
// setRoles(res.roles);

// React schedules the state update. Once the component renders with the updated state, code that reads roles can access the fetched roles.

// For example:
// return (
//   <ul>
//     {roles.map((role) => (
//       <li key={role.id}>{role.name}</li>
//     ))}
//   </ul>
// );

// After the state update, the UI can display:
// - Admin
// - Editor
// React doesn't require you to manually modify the DOM. Updating the state lets React render the UI using the new value.

// One detail to remember: setRoles(...) doesn't mean that the roles variable immediately changes everywhere in the currently executing function. React schedules the state update, and the component receives the updated state on a subsequent render.

// 6. Trace the data from the backend to the screen
// Let's connect all the pieces using sample data.

// Suppose your component starts with:
// const [roles, setRoles] = useState<Role[]>([]);

// The state is initially an empty array.

// Then another part of the application calls:
// loadRoles();

// Here is what happens conceptually:
// Step 1
// Function is called
// loadRoles();

// The function starts executing.

// Step 2
// GraphQL request is started
// gqlFetch<{ roles: Role[] }>(ROLES_QUERY)

// The fetching helper executes the query.

// Step 3
// The request resolves
// {
//   roles: [
//     { id: "1", name: "Admin" },
//     { id: "2", name: "Editor" }
//   ]
// }

// The callback receives this object as res.

// Step 4
// The roles array is extracted
// res.roles

// The code gets the array without the surrounding response object.

// Step 5
// React state is updated
// setRoles(res.roles);

// The component can now render the fetched roles.

// The overall flow is:
// loadRoles()
//     ↓
// gqlFetch(ROLES_QUERY)
//     ↓
// Promise resolves with response data
//     ↓
// .then((res) => ...)
//     ↓
// setRoles(res.roles)
//     ↓
// React renders using the updated state

// Notice that the query, the response object, and the React state are three different things:
// - ROLES_QUERY describes the request.
// - res contains the returned response data.
// - roles is the state value used by the component.
// Keeping those three separate in your mind makes asynchronous React code much easier to understand.

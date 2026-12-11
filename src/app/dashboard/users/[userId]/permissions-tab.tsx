"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { CheckCircle2, ShieldCheck, XCircle } from "lucide-react";
import { Loading } from "@/components/loading";
import { cn } from "@/lib/utils";
import type { Permission } from "../../roles/type";
import type { UserDetail } from "../type";

/**
 * Read-only view of what this person can do, grouped by app (Permission.category).
 * A new app's permissions in the registry show up here automatically.
 * Editing happens through the "Edit staff role & permissions" button on the page.
 */
export function PermissionsTab({
  user,
  permissions,
  codenames,
  loading,
}: {
  user: UserDetail;
  permissions: Permission[] | undefined;
  codenames: string[] | undefined;
  loading: boolean;
}) {
  const [enabledOnly, setEnabledOnly] = useState(false);
  const fullAccess = user.hasFounderAccess;

  const enabled = useMemo(
    () =>
      fullAccess
        ? new Set((permissions ?? []).map((p) => p.codename))
        : new Set(codenames ?? []),
    [fullAccess, permissions, codenames],
  );

  const groups = useMemo(() => {
    const map = new Map<string, Permission[]>();
    for (const p of permissions ?? []) {
      const app = p.category || "General";
      map.set(app, [...(map.get(app) ?? []), p]);
    }
    return Array.from(map, ([app, perms]) => ({ app, perms }));
  }, [permissions]);

  if (loading || !permissions) return <Loading variant="inline" size="sm" className="py-12" />;

  const total = permissions.length;
  const enabledCount = permissions.filter((p) => enabled.has(p.codename)).length;

  return (
    <div className="space-y-6">
      {fullAccess && (
        <div className="flex items-start gap-3 rounded-md border bg-muted/40 p-4 text-sm">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p>
            {user.isFounder ? "The founder" : "Co-founders"} always{" "}
            {user.isFounder ? "has" : "have"} full access, so every permission is on and
            can&apos;t be changed here.
          </p>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        <Stat label="Total permissions" value={total} />
        <Stat label="Enabled" value={enabledCount} tone="good" />
        <Stat label="Disabled" value={total - enabledCount} />
      </div>

      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold">
            <ShieldCheck className="h-4 w-4 text-muted-foreground" />
            Permissions
          </p>
          {!fullAccess && (
            <p className="text-xs text-muted-foreground">
              Role: {user.roles.map((r) => r.name).join(", ") || "none"}
              {user.hasCustomPermissions && " · with custom changes"}
            </p>
          )}
        </div>
        <Button
          size="sm"
          variant={enabledOnly ? "default" : "outline"}
          onClick={() => setEnabledOnly((v) => !v)}
        >
          Enabled only
        </Button>
      </div>

      <div className="space-y-4">
        {groups.map(({ app, perms }) => {
          const on = perms.filter((p) => enabled.has(p.codename));
          const shown = enabledOnly ? on : perms;
          if (shown.length === 0) return null;
          return (
            <section key={app} className="overflow-hidden rounded-md border">
              <header className="flex items-center justify-between bg-muted/50 px-4 py-2.5">
                <div>
                  <p className="text-sm font-semibold">{app}</p>
                  <p className="text-xs text-muted-foreground">
                    {on.length} of {perms.length} enabled
                  </p>
                </div>
                <span className="text-xs text-muted-foreground">{perms.length}</span>
              </header>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                {shown.map((p) => {
                  const isOn = enabled.has(p.codename);
                  return (
                    <div
                      key={p.codename}
                      className="flex items-start gap-2.5 border-t px-4 py-3 first:border-t-0"
                    >
                      {isOn ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/60" />
                      )}
                      <div className="min-w-0">
                        <p className={cn("text-sm font-medium", !isOn && "text-muted-foreground")}>
                          {p.label}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {isOn ? "Allowed" : "Not allowed"}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
        {groups.length === 0 && (
          <p className="text-sm text-muted-foreground">No permissions available.</p>
        )}
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone?: "good";
}) {
  return (
    <div className="rounded-md border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-1 text-2xl font-semibold",
          tone === "good" && "text-green-600",
        )}
      >
        {value}
      </p>
    </div>
  );
}
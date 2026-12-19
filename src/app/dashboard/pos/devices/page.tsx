// app/dashboard/pos/devices/page.tsx
"use client";

import { Plus, Smartphone, Tablet } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";

import { useAuth } from "@/components/auth-provider";
import { useBranch } from "@/components/branch-provider";
import { useConfirm } from "@/components/confirm-provider";
import { Loading } from "@/components/loading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GraphQLError, gqlFetch } from "@/lib/graphql-client";
import { POS_PERMISSIONS } from "@/lib/pos/config";
import {
  CREATE_POS_PAIRING_CODE_MUTATION,
  POS_DEVICES_QUERY,
  POS_WAITSTAFF_QUERY,
  REVOKE_POS_DEVICE_MUTATION,
  type PosDevice,
  type PosMode,
  type PosWaiter,
} from "@/lib/pos/documents";

const SELECT = "h-10 w-full rounded-md border bg-background px-3 text-sm";

export default function PosDevicesPage() {
  const { hasPermission } = useAuth();
  if (!hasPermission(POS_PERMISSIONS.manageDevices)) {
    return <p className="mx-auto max-w-lg py-16 text-sm text-muted-foreground">You don't have permission to manage POS devices.</p>;
  }
  return <Devices />;
}

function Devices() {
  const confirm = useConfirm();
  const [devices, setDevices] = useState<PosDevice[] | null>(null);
  const [waiters, setWaiters] = useState<PosWaiter[]>([]);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const d = await gqlFetch<{ posDevices: PosDevice[] }>(POS_DEVICES_QUERY, { includeRevoked: false });
      setDevices(d.posDevices);
    } catch (e) {
      toast.error(e instanceof GraphQLError ? e.message : "Could not load devices.");
      setDevices([]);
    }
    // Needed only to lock a phone to one waiter; a manager without waitstaff access just can't.
    try {
      const w = await gqlFetch<{ posWaitstaff: PosWaiter[] }>(POS_WAITSTAFF_QUERY);
      setWaiters(w.posWaitstaff.filter((x) => x.isActive));
    } catch {
      setWaiters([]);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const revoke = async (d: PosDevice) => {
    const ok = await confirm({
      title: `Remove ${d.name}?`,
      description: "It stops working straight away, even if someone is signed in on it. To use it again, pair it with a new code.",
      confirmLabel: "Remove device",
      destructive: true,
    });
    if (!ok) return;
    setBusyId(d.id);
    try {
      const r = await gqlFetch<{ revokePosDevice: { success: boolean; errors?: { message: string }[] } }>(
        REVOKE_POS_DEVICE_MUTATION,
        { deviceId: d.id },
      );
      if (r.revokePosDevice.success) {
        toast.success("Device removed.");
        await reload();
      } else toast.error(r.revokePosDevice.errors?.[0]?.message ?? "Could not remove the device.");
    } catch (e) {
      toast.error(e instanceof GraphQLError ? e.message : "Something went wrong.");
    } finally {
      setBusyId(null);
    }
  };

  if (devices === null) return <Loading variant="section" />;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">POS devices</h1>
          <p className="text-sm text-muted-foreground">
            Tablets and phones that may open the point of sale. A waiter's PIN only works on a paired device.
          </p>
        </div>
        <Button onClick={() => setCreating(true)}>
          <Plus className="mr-1 size-4" /> Pair a device
        </Button>
      </div>

      {devices.length === 0 ? (
        <p className="rounded-xl border p-8 text-center text-sm text-muted-foreground">
          No devices yet. Pair the tablet at the till or a waiter's phone to get started.
        </p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {devices.map((d) => {
            const Icon = d.mode === "station" ? Tablet : Smartphone;
            return (
              <li key={d.id} className="flex items-center gap-4 p-4">
                <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{d.name}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {d.branchName}
                    {d.assignedUserName ? ` · ${d.assignedUserName}'s phone` : ""}
                    {" · "}
                    {d.lastSeenAt ? `last used ${new Date(d.lastSeenAt).toLocaleString()}` : "not used yet"}
                  </p>
                </div>
                <Badge variant="secondary">{d.mode === "station" ? "Shared terminal" : "Personal phone"}</Badge>
                <Button variant="outline" size="sm" disabled={busyId === d.id} onClick={() => revoke(d)}>
                  Remove
                </Button>
              </li>
            );
          })}
        </ul>
      )}

      <PairDialog open={creating} onOpenChange={setCreating} waiters={waiters} onCreated={reload} />
    </div>
  );
}

function PairDialog({
  open,
  onOpenChange,
  waiters,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  waiters: PosWaiter[];
  onCreated: () => void | Promise<void>;
}) {
  const { branches } = useBranch();
  const [name, setName] = useState("");
  const [mode, setMode] = useState<PosMode>("station");
  const [branchId, setBranchId] = useState("");
  const [assignedUserId, setAssignedUserId] = useState("");
  const [busy, setBusy] = useState(false);
  const [issued, setIssued] = useState<{ code: string; expiresAt: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    setName("");
    setMode("station");
    setAssignedUserId("");
    setIssued(null);
    setBranchId(branches[0]?.id ?? "");
  }, [open, branches]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await gqlFetch<{
        createPosPairingCode: { success: boolean; pairing: { code: string; expiresAt: string } | null; errors?: { message: string }[] };
      }>(CREATE_POS_PAIRING_CODE_MUTATION, {
        input: { name, mode, branchId, assignedUserId: mode === "personal" && assignedUserId ? assignedUserId : null },
      });
      if (r.createPosPairingCode.success && r.createPosPairingCode.pairing) {
        setIssued(r.createPosPairingCode.pairing);
        await onCreated();
      } else toast.error(r.createPosPairingCode.errors?.[0]?.message ?? "Could not create a pairing code.");
    } catch (err) {
      toast.error(err instanceof GraphQLError ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{issued ? "Enter this code on the device" : "Pair a device"}</DialogTitle>
        </DialogHeader>

        {issued ? (
          <CodeView code={issued.code} expiresAt={issued.expiresAt} onDone={() => onOpenChange(false)} />
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div>
              <Label htmlFor="dev-name">Device name</Label>
              <Input id="dev-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Bar tablet" required maxLength={80} />
            </div>

            <fieldset className="grid grid-cols-2 gap-3">
              <legend className="mb-1 text-sm font-medium">What is it?</legend>
              {(
                [
                  ["station", "Shared terminal", "One tablet at the till. Waiters post with their own PIN."],
                  ["personal", "Personal phone", "A waiter's own phone. Everything is under their name."],
                ] as const
              ).map(([value, title, hint]) => (
                <label
                  key={value}
                  className={`cursor-pointer rounded-xl border p-3 text-sm ${mode === value ? "border-primary ring-2 ring-primary" : "hover:bg-muted"}`}
                >
                  <input type="radio" name="mode" className="sr-only" checked={mode === value} onChange={() => setMode(value)} />
                  <span className="block font-medium">{title}</span>
                  <span className="text-muted-foreground">{hint}</span>
                </label>
              ))}
            </fieldset>

            <div>
              <Label htmlFor="dev-branch">Branch</Label>
              <select id="dev-branch" className={SELECT} value={branchId} onChange={(e) => setBranchId(e.target.value)} required>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            {mode === "personal" && (
              <div>
                <Label htmlFor="dev-user">Lock to one waiter (optional)</Label>
                <select id="dev-user" className={SELECT} value={assignedUserId} onChange={(e) => setAssignedUserId(e.target.value)}>
                  <option value="">Any waiter on this branch</option>
                  {waiters.map((w) => (
                    <option key={w.userId} value={w.userId}>
                      {w.firstName} {w.lastName}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy || !name.trim() || !branchId}>
                {busy ? "Creating…" : "Create code"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function CodeView({ code, expiresAt, onDone }: { code: string; expiresAt: string; onDone: () => void }) {
  const [left, setLeft] = useState(() => Math.max(0, Math.round((new Date(expiresAt).getTime() - Date.now()) / 1000)));
  useEffect(() => {
    const t = setInterval(() => setLeft(Math.max(0, Math.round((new Date(expiresAt).getTime() - Date.now()) / 1000))), 1000);
    return () => clearInterval(t);
  }, [expiresAt]);
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");

  return (
    <div className="space-y-4 text-center">
      <p className="font-mono text-5xl font-semibold tracking-widest" aria-label={`Pairing code ${code.split("").join(" ")}`}>
        {code}
      </p>
      <p className="text-sm text-muted-foreground" role="timer">
        {left > 0 ? `Works once, for ${mm}:${ss} more.` : "This code has expired. Create a new one."}
      </p>
      <p className="text-sm">
        On the device, open <strong>{typeof window !== "undefined" ? `${window.location.origin}/pos` : "/pos"}</strong> and type the code.
      </p>
      <DialogFooter>
        <Button onClick={onDone}>Done</Button>
      </DialogFooter>
    </div>
  );
}

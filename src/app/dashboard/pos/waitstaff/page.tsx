// app/dashboard/pos/waitstaff/page.tsx
"use client";

import { Plus } from "lucide-react";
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
  CREATE_WAITER_MUTATION,
  POS_WAITSTAFF_QUERY,
  RESET_POS_PIN_MUTATION,
  SET_POS_ACCESS_ACTIVE_MUTATION,
  UNLOCK_POS_CREDENTIAL_MUTATION,
  type PosWaiter,
} from "@/lib/pos/documents";
import { generatePin, suggestHandle } from "@/lib/pos/pin";

type Result = { success: boolean; errors?: { message: string }[] };

export default function WaitstaffPage() {
  const { hasPermission } = useAuth();
  if (!hasPermission(POS_PERMISSIONS.manageWaitstaff)) {
    return <p className="mx-auto max-w-lg py-16 text-sm text-muted-foreground">You don't have permission to manage waitstaff.</p>;
  }
  return <Waitstaff />;
}

function Waitstaff() {
  const confirm = useConfirm();
  const [rows, setRows] = useState<PosWaiter[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [resetFor, setResetFor] = useState<PosWaiter | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setRows((await gqlFetch<{ posWaitstaff: PosWaiter[] }>(POS_WAITSTAFF_QUERY)).posWaitstaff);
    } catch (e) {
      toast.error(e instanceof GraphQLError ? e.message : "Could not load waitstaff.");
      setRows([]);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const run = async (w: PosWaiter, doc: string, variables: Record<string, unknown>, key: string, ok: string) => {
    setBusyId(w.userId);
    try {
      const d = await gqlFetch<Record<string, Result>>(doc, variables);
      if (d[key].success) {
        toast.success(ok);
        await reload();
      } else toast.error(d[key].errors?.[0]?.message ?? "Something went wrong.");
    } catch (e) {
      toast.error(e instanceof GraphQLError ? e.message : "Something went wrong.");
    } finally {
      setBusyId(null);
    }
  };

  const toggleActive = async (w: PosWaiter) => {
    if (w.isActive) {
      const ok = await confirm({
        title: `Stop ${w.firstName} signing in?`,
        description: "They can no longer open the point of sale. Their past orders and commission stay on record.",
        confirmLabel: "Stop access",
        destructive: true,
      });
      if (!ok) return;
    }
    await run(w, SET_POS_ACCESS_ACTIVE_MUTATION, { input: { userId: w.userId, isActive: !w.isActive } },
      "setPosAccessActive", w.isActive ? "Access stopped." : "Access restored.");
  };

  if (rows === null) return <Loading variant="section" />;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Waitstaff</h1>
          <p className="text-sm text-muted-foreground">People who sign in to the point of sale with a name and PIN. They can't open the back office.</p>
        </div>
        <Button onClick={() => setAdding(true)}>
          <Plus className="mr-1 size-4" /> Add waitstaff
        </Button>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-xl border p-8 text-center text-sm text-muted-foreground">No waitstaff yet.</p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {rows.map((w) => (
            <li key={w.userId} className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">
                  {w.firstName} {w.lastName}
                </p>
                <p className="text-sm text-muted-foreground">Signs in as “{w.handle}”</p>
              </div>
              {!w.isActive && <Badge variant="secondary">No access</Badge>}
              {w.isLocked && <Badge variant="destructive">Locked</Badge>}
              {w.mustChangePin && <Badge variant="outline">Temporary PIN</Badge>}
              {w.isLocked && (
                <Button size="sm" variant="outline" disabled={busyId === w.userId}
                  onClick={() => run(w, UNLOCK_POS_CREDENTIAL_MUTATION, { userId: w.userId }, "unlockPosCredential", "Unlocked.")}>
                  Unlock
                </Button>
              )}
              <Button size="sm" variant="outline" disabled={busyId === w.userId} onClick={() => setResetFor(w)}>
                Reset PIN
              </Button>
              <Button size="sm" variant="outline" disabled={busyId === w.userId} onClick={() => toggleActive(w)}>
                {w.isActive ? "Stop access" : "Restore access"}
              </Button>
            </li>
          ))}
        </ul>
      )}

      <AddDialog open={adding} onOpenChange={setAdding} onSaved={reload} />
      <ResetDialog waiter={resetFor} onClose={() => setResetFor(null)} onSaved={reload} />
    </div>
  );
}

const PERMS: { codename: string; label: string; founderOnly?: boolean }[] = [
  { codename: POS_PERMISSIONS.sell, label: "Take orders and manage tabs" },
  { codename: POS_PERMISSIONS.takePayment, label: "Take payments and print receipts" },
  { codename: POS_PERMISSIONS.viewKitchen, label: "Use the kitchen display" },
  { codename: POS_PERMISSIONS.manageShift, label: "Open and close their own shift" },
  { codename: POS_PERMISSIONS.actForWaiters, label: "Run a shared terminal (other waiters post with their own PIN)", founderOnly: true },
];

function AddDialog({ open, onOpenChange, onSaved }: { open: boolean; onOpenChange: (o: boolean) => void; onSaved: () => void | Promise<void> }) {
  const { user } = useAuth();
  const { branches } = useBranch();
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [handle, setHandle] = useState("");
  const [handleTouched, setHandleTouched] = useState(false);
  const [pin, setPin] = useState("");
  const [perms, setPerms] = useState<string[]>([POS_PERMISSIONS.sell, POS_PERMISSIONS.takePayment, POS_PERMISSIONS.manageShift]);
  const [branchIds, setBranchIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFirst(""); setLast(""); setHandle(""); setHandleTouched(false);
    setPin(generatePin());
    setPerms([POS_PERMISSIONS.sell, POS_PERMISSIONS.takePayment, POS_PERMISSIONS.manageShift]);
    setBranchIds(branches.length === 1 ? [branches[0].id] : []);
  }, [open, branches]);

  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (branches.length > 1 && branchIds.length === 0) return toast.error("Choose at least one branch.");
    setBusy(true);
    try {
      const d = await gqlFetch<{ createWaiter: Result }>(CREATE_WAITER_MUTATION, {
        input: {
          firstName: first, lastName: last, handle, pin,
          permissionCodenames: perms,
          branchIds: branches.length > 1 ? branchIds : null,
        },
      });
      if (d.createWaiter.success) {
        toast.success(`Added. Their temporary PIN is ${pin}. They choose their own at first sign-in.`, { autoClose: 15000 });
        await onSaved();
        onOpenChange(false);
      } else toast.error(d.createWaiter.errors?.[0]?.message ?? "Could not add this person.");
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
          <DialogTitle>Add waitstaff</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="w-first">First name</Label>
              <Input id="w-first" value={first} required onChange={(e) => { setFirst(e.target.value); if (!handleTouched) setHandle(suggestHandle(e.target.value)); }} />
            </div>
            <div>
              <Label htmlFor="w-last">Last name</Label>
              <Input id="w-last" value={last} required onChange={(e) => setLast(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="w-handle">Sign-in name</Label>
              <Input id="w-handle" value={handle} required autoCapitalize="none" onChange={(e) => { setHandle(e.target.value.toLowerCase()); setHandleTouched(true); }} />
            </div>
            <div>
              <Label htmlFor="w-pin">Temporary PIN</Label>
              <div className="flex gap-2">
                <Input id="w-pin" value={pin} inputMode="numeric" maxLength={6} required className="font-mono" onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} />
                <Button type="button" variant="outline" onClick={() => setPin(generatePin())}>New</Button>
              </div>
            </div>
          </div>

          <fieldset className="space-y-2">
            <legend className="mb-1 text-sm font-medium">What can they do?</legend>
            {PERMS.filter((p) => !p.founderOnly || user?.hasFounderAccess).map((p) => (
              <label key={p.codename} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={perms.includes(p.codename)} onChange={() => setPerms((l) => toggle(l, p.codename))} />
                {p.label}
              </label>
            ))}
          </fieldset>

          {branches.length > 1 && (
            <fieldset className="space-y-2">
              <legend className="mb-1 text-sm font-medium">Which branches?</legend>
              {branches.map((b) => (
                <label key={b.id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={branchIds.includes(b.id)} onChange={() => setBranchIds((l) => toggle(l, b.id))} />
                  {b.name}
                </label>
              ))}
            </fieldset>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Adding…" : "Add"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ResetDialog({ waiter, onClose, onSaved }: { waiter: PosWaiter | null; onClose: () => void; onSaved: () => void | Promise<void> }) {
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (waiter) setPin(generatePin());
  }, [waiter]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!waiter) return;
    setBusy(true);
    try {
      const d = await gqlFetch<{ resetPosPin: Result }>(RESET_POS_PIN_MUTATION, { input: { userId: waiter.userId, newPin: pin } });
      if (d.resetPosPin.success) {
        toast.success(`${waiter.firstName}'s temporary PIN is ${pin}. They choose their own at next sign-in.`, { autoClose: 15000 });
        await onSaved();
        onClose();
      } else toast.error(d.resetPosPin.errors?.[0]?.message ?? "Could not reset the PIN.");
    } catch (err) {
      toast.error(err instanceof GraphQLError ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={!!waiter} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reset PIN for {waiter?.firstName}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <p className="text-sm text-muted-foreground">This unlocks them too. Tell them the temporary PIN in person.</p>
          <div className="flex gap-2">
            <Input value={pin} inputMode="numeric" maxLength={6} required className="font-mono text-lg" aria-label="Temporary PIN" onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} />
            <Button type="button" variant="outline" onClick={() => setPin(generatePin())}>New</Button>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Reset PIN"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

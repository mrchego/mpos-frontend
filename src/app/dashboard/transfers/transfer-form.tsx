"use client";

import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { gqlFetch } from "@/lib/graphql-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CREATE_TRANSFER_MUTATION } from "./mutation";
import { TRANSFER_FORM_QUERY } from "./query";
import type { TransferForm as Options } from "./type";

const SELECT = "h-9 w-full min-w-0 rounded-md border bg-background px-3 text-sm";
const EMPTY = { rawMaterialId: "", quantity: "" };

export function TransferForm({ onSaved }: { onSaved: () => void }) {
  const [options, setOptions] = useState<Options | null>(null);
  const [toBranchId, setToBranchId] = useState("");
  const [lines, setLines] = useState([EMPTY]);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    gqlFetch<Options>(TRANSFER_FORM_QUERY)
      .then(setOptions)
      .catch((e: Error) => setError(e.message));
  }, [version]);

  const update = (index: number, patch: Partial<typeof EMPTY>) =>
    setLines(lines.map((l, i) => (i === index ? { ...l, ...patch } : l)));

  const ready = toBranchId && lines.every((l) => l.rawMaterialId && Number(l.quantity) > 0);

  async function save() {
    setSaving(true);
    setError("");
    try {
      const { r } = await gqlFetch<{ r: { success: boolean; errors?: { message: string }[] } }>(
        CREATE_TRANSFER_MUTATION,
        { input: { toBranchId, lines, note } },
      );
      if (!r.success) return setError(r.errors?.[0]?.message ?? "That did not save.");
      toast.success("Stock sent");
      setLines([EMPTY]);
      setNote("");
      setVersion((v) => v + 1);
      onSaved();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-3 rounded-lg border p-4">
      <h2 className="font-medium">Send stock</h2>
      <select aria-label="Destination branch" className={SELECT} value={toBranchId}
        onChange={(e) => setToBranchId(e.target.value)}>
        <option value="">Choose a destination branch</option>
        {options?.transferDestinations.map((b) => (
          <option key={b.id} value={b.id}>{b.name}</option>
        ))}
      </select>

      {lines.map((line, i) => (
        <div key={i} className="grid gap-2 sm:grid-cols-[1fr_8rem_auto]">
          <select aria-label="Item" className={SELECT} value={line.rawMaterialId}
            onChange={(e) => update(i, { rawMaterialId: e.target.value })}>
            <option value="">Choose an item</option>
            {options?.rawMaterials.items.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.quantityOnHand} {m.unit} on hand)
              </option>
            ))}
          </select>
          <Input aria-label="Quantity" type="number" inputMode="decimal" min="0" step="0.001"
            placeholder="Quantity" value={line.quantity}
            onChange={(e) => update(i, { quantity: e.target.value })} />
          <Button variant="ghost" disabled={lines.length === 1}
            onClick={() => setLines(lines.filter((_, x) => x !== i))}>
            Remove
          </Button>
        </div>
      ))}

      <Button variant="outline" onClick={() => setLines([...lines, EMPTY])}>Add item</Button>
      <Input aria-label="Note" placeholder="Note (optional)" value={note}
        onChange={(e) => setNote(e.target.value)} />
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button className="w-full sm:w-auto" disabled={!ready || saving} onClick={save}>
        {saving ? "Sending…" : "Send stock"}
      </Button>
    </section>
  );
}

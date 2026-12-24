"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { toast } from "react-toastify";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { toDocument } from "@/lib/apollo/documents";
import { MATERIALS, RECORD } from "./query";
import type { Result } from "./shared";

const field = "w-full min-w-0 rounded-md border bg-background p-2 text-sm";
const blank = { rawMaterialId: "", quantity: "", total: "" };

export function PurchaseForm({ suppliers, onSaved }: { suppliers: { id: string; name: string }[]; onSaved: () => void }) {
  const { hasPermission } = useAuth();
  const { data } = useQuery<{ rawMaterials: { items: { id: string; name: string; unit: string }[] } }>(toDocument(MATERIALS));
  const [record, { loading }] = useMutation<{ recordPurchase: Result }>(toDocument(RECORD));
  const [kind, setKind] = useState(hasPermission("purchases.add_quick_purchase") ? "quick" : "lpo");
  const [supplierId, setSupplierId] = useState("");
  const [sellerName, setSellerName] = useState("");
  const [lpoNumber, setLpoNumber] = useState("");
  const [paid, setPaid] = useState("");
  const [method, setMethod] = useState("cash");
  const [lines, setLines] = useState([blank]);
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());

  const total = lines.reduce((sum, l) => sum + Number(l.total || 0), 0).toFixed(2);
  const change = (i: number, patch: Partial<typeof blank>) =>
    setLines(lines.map((l, n) => (n === i ? { ...l, ...patch } : l)));

  async function save() {
    try {
      const response: { data?: { recordPurchase: Result } | null } = await record({
        variables: {
          input: {
            requestId, kind, lines, method, sellerName, lpoNumber,
            supplierId: supplierId || null,
            paid: kind === "quick" ? total : paid || "0",
          },
        },
      });
      const result: Result | undefined = response.data?.recordPurchase;
      if (!result?.success) return void toast.error(result?.errors[0]?.message ?? "Failed");
      toast.success("Stock received");
      setLines([blank]);
      setPaid("");
      setRequestId(crypto.randomUUID());
      onSaved();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed"); // same requestId: retry is safe
    }
  }

  return (
    <div className="space-y-3 rounded-lg border p-4">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <select className={field} value={kind} onChange={(e) => setKind(e.target.value)}>
          {hasPermission("purchases.add_quick_purchase") && <option value="quick">Quick market buy</option>}
          {hasPermission("purchases.add_purchase") && <option value="lpo">LPO purchase</option>}
        </select>
        <select className={field} value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
          <option value="">No supplier</option>
          {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        {kind === "quick" ? (
          <input className={field} placeholder="Seller, e.g. Mama Soko" value={sellerName} onChange={(e) => setSellerName(e.target.value)} />
        ) : (
          <>
            <input className={field} placeholder="LPO number" value={lpoNumber} onChange={(e) => setLpoNumber(e.target.value)} />
            <input className={field} type="number" min="0" placeholder="Paid now" value={paid} onChange={(e) => setPaid(e.target.value)} />
          </>
        )}
        <select className={field} value={method} onChange={(e) => setMethod(e.target.value)}>
          <option value="cash">Cash</option><option value="mpesa">M-Pesa</option>
          <option value="card">Card</option><option value="bank">Bank</option>
        </select>
      </div>

      {lines.map((line, i) => (
        <div key={i} className="grid gap-2 rounded-md border p-2 sm:grid-cols-[2fr_1fr_1fr_auto] sm:border-0 sm:p-0">
          <select className={field} value={line.rawMaterialId} onChange={(e) => change(i, { rawMaterialId: e.target.value })}>
            <option value="">Choose item</option>
            {data?.rawMaterials.items.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>)}
          </select>
          <input className={field} type="number" min="0" placeholder="Quantity" value={line.quantity} onChange={(e) => change(i, { quantity: e.target.value })} />
          <input className={field} type="number" min="0" placeholder="Total paid for it" value={line.total} onChange={(e) => change(i, { total: e.target.value })} />
          {lines.length > 1 && <Button variant="ghost" onClick={() => setLines(lines.filter((_, n) => n !== i))}>Remove</Button>}
        </div>
      ))}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button variant="outline" onClick={() => setLines([...lines, blank])}>Add item</Button>
        <span className="text-sm font-medium">Total: {total}</span>
        <Button disabled={loading || lines.some((l) => !l.rawMaterialId || !l.quantity || !l.total)} onClick={save}>
          Save purchase
        </Button>
      </div>
    </div>
  );
}

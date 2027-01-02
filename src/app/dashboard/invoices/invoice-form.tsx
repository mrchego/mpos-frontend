"use client";

import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { gqlFetch } from "@/lib/graphql-client";
import { requestId } from "@/lib/pos/sales";
import { useCompanyMoney } from "@/lib/use-company-money";
import { CREATE_INVOICE_MUTATION, UPDATE_INVOICE_MUTATION } from "./mutation";
import { INVOICE_CUSTOMERS_QUERY } from "./query";
import { SELECT, type Invoice, type InvoiceCustomer, type InvoicingResult } from "./type";

const EMPTY = { description: "", quantity: "1", unitPrice: "" };

export function InvoiceForm({ invoice, onSaved }: { invoice?: Invoice; onSaved: (id: string) => void }) {
  const { formatMoney, step } = useCompanyMoney();
  const [customers, setCustomers] = useState<InvoiceCustomer[]>([]);
  const [customerId, setCustomerId] = useState(invoice?.customerId ?? "");
  const [lines, setLines] = useState(
    invoice?.lines.map((l) => ({
      description: l.description, quantity: String(Number(l.quantity)), unitPrice: String(Number(l.unitPrice)),
    })) ?? [EMPTY],
  );
  const [dueDays, setDueDays] = useState(String(invoice?.dueDays ?? 14));
  const [note, setNote] = useState(invoice?.note ?? "");
  const [key, setKey] = useState(() => requestId());
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    gqlFetch<{ salesInvoiceCustomers: InvoiceCustomer[] }>(INVOICE_CUSTOMERS_QUERY)
      .then((d) => setCustomers(d.salesInvoiceCustomers))
      .catch((e: Error) => setError(e.message));
  }, []);

  const update = (index: number, patch: Partial<typeof EMPTY>) =>
    setLines(lines.map((l, i) => (i === index ? { ...l, ...patch } : l)));

  // Preview only: the server works out the real totals.
  const preview = lines.reduce((sum, l) => sum + Number(l.quantity || 0) * Number(l.unitPrice || 0), 0);
  const ready = customerId && lines.every(
    (l) => l.description.trim() && Number(l.quantity) > 0 && Number(l.unitPrice) > 0);

  async function save() {
    setSaving(true);
    setError("");
    const input = { customerId, lines, note, dueDays: Number(dueDays) };
    try {
      const { r } = await gqlFetch<InvoicingResult>(
        invoice ? UPDATE_INVOICE_MUTATION : CREATE_INVOICE_MUTATION,
        { input: invoice ? { ...input, invoiceId: invoice.id } : { ...input, requestId: key } },
      );
      if (!r.success) return setError(r.errors?.[0]?.message ?? "That did not save.");
      toast.success("Draft saved");
      if (!invoice) {
        setCustomerId("");
        setLines([EMPTY]);
        setNote("");
        setKey(requestId());
      }
      onSaved(r.invoiceId!);
    } catch (e) {
      setError((e as Error).message); // same key, so retrying is safe
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-3 rounded-lg border p-4">
      <h2 className="font-medium">{invoice ? "Edit draft" : "New invoice"}</h2>
      <div className="grid gap-2 sm:grid-cols-[1fr_10rem]">
        <select aria-label="Customer" className={SELECT} value={customerId}
          onChange={(e) => setCustomerId(e.target.value)}>
          <option value="">Choose a customer</option>
          {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm">
          Due in
          <Input type="number" min="0" max="365" value={dueDays} onChange={(e) => setDueDays(e.target.value)} />
          days
        </label>
      </div>

      {lines.map((line, i) => (
        <div key={i} className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_6rem_9rem_auto]">
          <Input className="col-span-2 sm:col-span-1" aria-label="Description" placeholder="What you are billing for"
            maxLength={200} value={line.description} onChange={(e) => update(i, { description: e.target.value })} />
          <Input aria-label="Quantity" type="number" inputMode="decimal" min="0" step="0.001" placeholder="Qty"
            value={line.quantity} onChange={(e) => update(i, { quantity: e.target.value })} />
          <Input aria-label="Unit price" type="number" inputMode="decimal" min="0" step={step} placeholder="Unit price"
            value={line.unitPrice} onChange={(e) => update(i, { unitPrice: e.target.value })} />
          <Button variant="ghost" className="col-span-2 sm:col-span-1" disabled={lines.length === 1}
            onClick={() => setLines(lines.filter((_, x) => x !== i))}>
            Remove
          </Button>
        </div>
      ))}

      <Button variant="outline" disabled={lines.length >= 100} onClick={() => setLines([...lines, EMPTY])}>
        Add line
      </Button>
      <Input aria-label="Note" placeholder="Note shown on the invoice (optional)" maxLength={500}
        value={note} onChange={(e) => setNote(e.target.value)} />
      <p className="text-right font-medium tabular-nums">Total {formatMoney(preview)}</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button className="w-full sm:w-auto" disabled={!ready || saving} onClick={save}>
        {saving ? "Saving…" : "Save draft"}
      </Button>
    </section>
  );
}

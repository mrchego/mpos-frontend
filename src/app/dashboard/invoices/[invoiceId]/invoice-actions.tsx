"use client";

import { useState } from "react";
import { toast } from "react-toastify";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { gqlFetch } from "@/lib/graphql-client";
import { requestId } from "@/lib/pos/sales";
import { useCompanyMoney } from "@/lib/use-company-money";
import {
  CREDIT_NOTE_MUTATION, DISCARD_INVOICE_MUTATION, ISSUE_INVOICE_MUTATION, VOID_INVOICE_MUTATION,
} from "../mutation";
import type { Invoice, InvoicingResult } from "../type";

export function InvoiceActions({ invoice, onChanged, onDiscarded }: {
  invoice: Invoice; onChanged: () => void; onDiscarded: () => void;
}) {
  const { hasPermission } = useAuth();
  const { step } = useCompanyMoney();
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [voidReason, setVoidReason] = useState("");
  const [key, setKey] = useState(() => requestId());
  const [confirming, setConfirming] = useState<"issue" | "discard" | "void" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const draft = invoice.status === "draft";
  const issued = invoice.status === "issued";
  const left = Number(invoice.total) - Number(invoice.credited);

  async function run(mutation: string, variables: object, done: string, after: () => void) {
    setBusy(true);
    setError("");
    try {
      const { r } = await gqlFetch<InvoicingResult>(mutation, variables);
      if (!r.success) return setError(r.errors?.[0]?.message ?? "That did not work.");
      toast.success(done);
      setConfirming(null);
      after();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const id = { invoiceId: invoice.id };

  return (
    <div className="space-y-4 print:hidden">
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      {draft && (
        <div className="flex flex-col gap-2 sm:flex-row">
          {hasPermission("invoicing.issue_invoice") && hasPermission("customers.give_credit") && (
            <Button disabled={busy} onClick={() => confirming === "issue"
              ? run(ISSUE_INVOICE_MUTATION, id, "Invoice issued", onChanged) : setConfirming("issue")}>
              {confirming === "issue" ? "Confirm: add to their account" : "Issue invoice"}
            </Button>
          )}
          {hasPermission("invoicing.add_invoice") && (
            <Button variant="outline" disabled={busy} onClick={() => confirming === "discard"
              ? run(DISCARD_INVOICE_MUTATION, id, "Draft discarded", onDiscarded) : setConfirming("discard")}>
              {confirming === "discard" ? "Confirm discard" : "Discard draft"}
            </Button>
          )}
        </div>
      )}

      {issued && left > 0 && hasPermission("invoicing.add_credit_note") && (
        <section className="space-y-2 rounded-lg border p-4">
          <h2 className="font-medium">Raise a credit note</h2>
          <div className="grid gap-2 sm:grid-cols-[10rem_1fr_auto]">
            <Input aria-label="Amount to credit" type="number" inputMode="decimal" min="0" step={step}
              placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
            <Input aria-label="Reason for the credit" placeholder="Reason" maxLength={200}
              value={reason} onChange={(e) => setReason(e.target.value)} />
            <Button disabled={busy || !(Number(amount) > 0) || !reason.trim()}
              onClick={() => run(CREDIT_NOTE_MUTATION,
                { input: { ...id, amount, reason, requestId: key } }, "Credit note raised",
                () => { setAmount(""); setReason(""); setKey(requestId()); onChanged(); })}>
              Credit
            </Button>
          </div>
        </section>
      )}

      {issued && invoice.creditNotes.length === 0 && hasPermission("invoicing.void_invoice") && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input aria-label="Reason for voiding" placeholder="Reason for voiding" maxLength={200}
            value={voidReason} onChange={(e) => setVoidReason(e.target.value)} />
          <Button variant="destructive" disabled={busy || !voidReason.trim()}
            onClick={() => confirming === "void"
              ? run(VOID_INVOICE_MUTATION, { input: { ...id, reason: voidReason } }, "Invoice voided", onChanged)
              : setConfirming("void")}>
            {confirming === "void" ? "Confirm void" : "Void invoice"}
          </Button>
        </div>
      )}
    </div>
  );
}

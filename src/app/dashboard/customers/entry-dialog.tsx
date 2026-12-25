"use client";

import { FormEvent, useState } from "react";
import { Field, FormError } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useCompanyMoney } from "@/lib/use-company-money";
import { DEPOSIT, PAY_FROM_WALLET, RECORD_DEBT, RECORD_REPAYMENT, REFUND } from "./mutation";
import { runMutation } from "./run-mutation";

export const ACTIONS = {
  debt: { title: "Add debt", query: RECORD_DEBT, permission: "customers.give_credit", method: false, note: true },
  repay: { title: "Record repayment", query: RECORD_REPAYMENT, permission: "customers.receive_repayment", method: true, note: true },
  walletPay: { title: "Pay from wallet", query: PAY_FROM_WALLET, permission: "customers.receive_repayment", method: false, note: false },
  deposit: { title: "Deposit to wallet", query: DEPOSIT, permission: "customers.manage_wallet", method: true, note: true },
  refund: { title: "Refund from wallet", query: REFUND, permission: "customers.manage_wallet", method: true, note: true },
} as const;

export type Action = keyof typeof ACTIONS;

export function EntryDialog({ action, customerId, onClose, onSaved }: {
  action: Action; customerId: string; onClose: () => void; onSaved: () => void;
}) {
  const config = ACTIONS[action];
  const { step, currency } = useCompanyMoney();
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [method, setMethod] = useState("cash");
  const [dueDate, setDueDate] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // One id per opened dialog: retrying after a network drop cannot record twice.
  const [requestId] = useState(() => crypto.randomUUID());

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const input = {
      customerId, amount, requestId,
      ...(config.note && { note }),
      ...(config.method && { method }),
      ...(action === "debt" && { dueDate: dueDate || null }),
    };
    const message = await runMutation(config.query, { input }, "Saved");
    setBusy(false);
    if (message) return setError(message);
    onSaved();
    onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader><DialogTitle>{config.title}</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <Field label={`Amount (${currency})`} htmlFor="amount">
            <Input id="amount" type="number" min={step} step={step} required autoFocus
              value={amount} onChange={(e) => setAmount(e.target.value)} />
          </Field>
          {config.method && (
            <Field label="Paid by" htmlFor="method">
              <select id="method" value={method} onChange={(e) => setMethod(e.target.value)}
                className="h-9 w-full rounded-md border bg-background px-3 text-sm">
                <option value="cash">Cash</option>
                <option value="mpesa">M-Pesa</option>
                <option value="card">Card</option>
                <option value="cheque">Cheque</option>
              </select>
            </Field>
          )}
          {action === "debt" && (
            <Field label="Due date" htmlFor="due" hint="Leave empty for due today.">
              <Input id="due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </Field>
          )}
          {config.note && (
            <Field label="Note" htmlFor="note">
              <Input id="note" required maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
          )}
          <FormError message={error} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={busy}>{config.title}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

"use client";

import { FormEvent, useState } from "react";
import { Field, FormError } from "@/components/form-field";
import { PhoneInput } from "@/components/phone-input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { moneyInputValue } from "@/lib/money";
import { useCompanyMoney } from "@/lib/use-company-money";
import { CREATE_CUSTOMER, UPDATE_CUSTOMER } from "./mutation";
import { runMutation } from "./run-mutation";
import type { Customer } from "./types";

/** Mount it only while open, so every opening starts with fresh values. */
export function CustomerDialog({ customer, onClose, onSaved }: {
  customer?: Customer; onClose: () => void; onSaved: () => void;
}) {
  const { step, currency } = useCompanyMoney();
  const [form, setForm] = useState({
    name: customer?.name ?? "", phone: customer?.phone ?? "", email: customer?.email ?? "",
    address: customer?.address ?? "", taxId: customer?.taxId ?? "", notes: customer?.notes ?? "",
    creditLimit: moneyInputValue(customer?.creditLimit ?? "0"),
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const input = customer ? { ...form, customerId: customer.id } : form;
    const message = await runMutation(customer ? UPDATE_CUSTOMER : CREATE_CUSTOMER, { input },
      customer ? "Customer updated" : "Customer added");
    setBusy(false);
    if (message) return setError(message);
    onSaved();
    onClose();
  }

  const text = (key: "name" | "email" | "address" | "taxId" | "notes", label: string, required = false) => (
    <Field label={label} htmlFor={key}>
      <Input id={key} required={required} type={key === "email" ? "email" : "text"}
        value={form[key]} onChange={(e) => set(key)(e.target.value)} />
    </Field>
  );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>{customer ? "Edit customer" : "Add customer"}</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          {text("name", "Name", true)}
          <Field label="Phone" htmlFor="phone">
            <PhoneInput id="phone" required value={form.phone} onChange={set("phone")} inspect />
          </Field>
          <Field label={`Credit limit (${currency})`} htmlFor="creditLimit">
            <Input id="creditLimit" type="number" min="0" step={step} required value={form.creditLimit}
              onChange={(e) => set("creditLimit")(e.target.value)} />
          </Field>
          {text("email", "Email")}
          {text("address", "Address")}
          {text("taxId", "KRA PIN / tax ID")}
          <div className="sm:col-span-2">{text("notes", "Notes")}</div>
          <div className="sm:col-span-2"><FormError message={error} /></div>
          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={busy}>Save customer</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

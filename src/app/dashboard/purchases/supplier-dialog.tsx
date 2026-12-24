"use client";

import { useState } from "react";
import { useMutation } from "@apollo/client/react";
import { PhoneInput } from "@/components/phone-input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toDocument } from "@/lib/apollo/documents";
import { ADD_SUPPLIER, UPDATE_SUPPLIER } from "./query";
import { report, type Result, type Supplier } from "./shared";

const fields = [
  ["name", "Supplier name *"], ["email", "Email"], ["phone", "Phone"], ["location", "Location"],
  ["taxIdentifier", "Tax identifier (KRA PIN)"], ["paymentTerms", "Payment terms"], ["comments", "Supplier comments"],
] as const;

/** Mount it only while open, so the form always starts from the right supplier. */
export function SupplierDialog({ supplier, onClose, onSaved }: { supplier?: Supplier; onClose: () => void; onSaved: () => void }) {
  const [values, setValues] = useState(
    () => Object.fromEntries(fields.map(([k]) => [k, supplier?.[k] ?? ""])) as Record<(typeof fields)[number][0], string>,
  );
  const [create, creating] = useMutation<{ createSupplier: Result }>(toDocument(ADD_SUPPLIER));
  const [update, updating] = useMutation<{ updateSupplier: Result }>(toDocument(UPDATE_SUPPLIER));

  async function submit() {
    const ok = await report(
      supplier
        ? update({ variables: { supplierId: supplier.id, input: values } }).then((r) => r.data?.updateSupplier)
        : create({ variables: { input: values } }).then((r) => r.data?.createSupplier),
    );
    if (ok) {
      onSaved();
      onClose();
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{supplier ? "Edit supplier" : "Create new supplier"}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map(([key, label]) => {
            const set = (v: string) => setValues((old) => ({ ...old, [key]: v }));
            const wide = key === "taxIdentifier" || key === "paymentTerms" || key === "comments";
            return (
              <div key={key} className={wide ? "space-y-1 sm:col-span-2" : "space-y-1"}>
                <Label htmlFor={key}>{label}</Label>
                {key === "phone" ? (
                  <PhoneInput id={key} value={values.phone} onChange={set} />
                ) : (
                  <Input id={key} value={values[key]} onChange={(e) => set(e.target.value)} />
                )}
              </div>
            );
          })}
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button disabled={creating.loading || updating.loading || !values.name.trim()} onClick={submit}>Submit</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

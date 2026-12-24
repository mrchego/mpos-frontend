"use client";

import { useState } from "react";
import { useMutation } from "@apollo/client/react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toDocument } from "@/lib/apollo/documents";
import { useCompanyMoney } from "@/lib/use-company-money";
import { PAY_SUPPLIER } from "../../query";
import { report, type Result } from "../../shared";

type Invoice = { id: string; number: number; total: string; paid: string };

export function PayDialog({ supplierId, invoices, onClose, onPaid }: { supplierId: string; invoices: Invoice[]; onClose: () => void; onPaid: () => void }) {
  const { formatMoney } = useCompanyMoney();
  const [pay, { loading }] = useMutation<{ paySupplier: Result }>(toDocument(PAY_SUPPLIER));
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [method, setMethod] = useState("cash");
  const owing = invoices.filter((i) => Number(i.total) > Number(i.paid));
  const payments = Object.entries(amounts).filter(([, a]) => Number(a) > 0).map(([purchaseId, amount]) => ({ purchaseId, amount }));
  const sum = payments.reduce((n, p) => n + Number(p.amount), 0).toFixed(2);

  async function submit() {
    if (await report(pay({ variables: { supplierId, payments, method } }).then((r) => r.data?.paySupplier))) {
      onPaid();
      onClose();
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>Pay Multiple Invoices</DialogTitle></DialogHeader>
        <select className="rounded-md border bg-background p-2 text-sm" value={method} onChange={(e) => setMethod(e.target.value)}>
          <option value="cash">Cash</option><option value="mpesa">M-Pesa</option>
          <option value="card">Card</option><option value="bank">Bank</option>
        </select>
        {!owing.length && <p className="text-sm text-muted-foreground">This supplier has no invoices with a balance.</p>}
        {owing.map((i) => {
          const due = (Number(i.total) - Number(i.paid)).toFixed(2);
          return (
            <div key={i.id} className="flex flex-wrap items-center gap-3 text-sm">
              <input type="checkbox" checked={!!amounts[i.id]} aria-label={`Pay invoice ${i.number}`}
                onChange={(e) => setAmounts({ ...amounts, [i.id]: e.target.checked ? due : "" })} />
              <span className="flex-1">PO #{i.number} · balance {formatMoney(due)}</span>
              <Input className="w-full sm:w-32" type="number" min="0" value={amounts[i.id] ?? ""}
                onChange={(e) => setAmounts({ ...amounts, [i.id]: e.target.value })} />
            </div>
          );
        })}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium">Total: {formatMoney(sum)}</span>
          <Button disabled={loading || !payments.length} onClick={submit}>Submit</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

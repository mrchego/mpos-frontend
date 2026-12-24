"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation } from "@apollo/client/react";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { useConfirm } from "@/components/confirm-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toDocument } from "@/lib/apollo/documents";
import { useCompanyMoney } from "@/lib/use-company-money";
import { DELETE_SUPPLIER } from "./query";
import { DataTable, report, type Result, type Supplier } from "./shared";
import { SupplierDialog } from "./supplier-dialog";

const PAGE = 10;

export function SuppliersTab({ suppliers, onChanged }: { suppliers: Supplier[]; onChanged: () => void }) {
  const { hasPermission } = useAuth();
  const { formatMoney } = useCompanyMoney();
  const confirm = useConfirm();
  const [remove] = useMutation<{ deleteSupplier: Result }>(toDocument(DELETE_SUPPLIER));
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<Supplier | "new" | null>(null);
  const canManage = hasPermission("purchases.manage_suppliers");

  const found = suppliers.filter((s) =>
    [s.name, s.phone, s.email, s.taxIdentifier].join(" ").toLowerCase().includes(search.toLowerCase()),
  );
  const pages = Math.max(1, Math.ceil(found.length / PAGE));
  const current = Math.min(page, pages - 1);

  async function destroy(s: Supplier) {
    if (!(await confirm({ description: `Delete ${s.name}?`, confirmLabel: "Delete", destructive: true }))) return;
    if (await report(remove({ variables: { supplierId: s.id } }).then((r) => r.data?.deleteSupplier))) onChanged();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-between">
        <Input className="sm:max-w-xs" placeholder="Search suppliers..." value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0); }} />
        {canManage && <Button onClick={() => setEditing("new")}><Plus className="size-4" /> Add Supplier</Button>}
      </div>

      <DataTable
        head={["Supplier", "Payment Terms", "Mobile", "KRA PIN", "Email", "Balance", "Actions"]}
        empty="No suppliers found"
        rows={found.slice(current * PAGE, (current + 1) * PAGE).map((s) => ({
          key: s.id,
          cells: [
            <Link key="n" className="font-medium text-primary hover:underline" href={`/dashboard/purchases/suppliers/${s.id}`}>{s.name}</Link>,
            s.paymentTerms || "—", s.phone || "—", s.taxIdentifier || "—", s.email || "—", formatMoney(s.balance),
            <div key="a" className="flex gap-1">
              <Link className="p-2" aria-label={`View ${s.name}`} href={`/dashboard/purchases/suppliers/${s.id}`}><Eye className="size-4" /></Link>
              {canManage && (
                <>
                  <Button size="icon" variant="ghost" aria-label={`Edit ${s.name}`} onClick={() => setEditing(s)}><Pencil className="size-4" /></Button>
                  <Button size="icon" variant="ghost" aria-label={`Delete ${s.name}`} onClick={() => destroy(s)}><Trash2 className="size-4" /></Button>
                </>
              )}
            </div>,
          ],
        }))}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span>{found.length} suppliers · page {current + 1} of {pages}</span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={current === 0} onClick={() => setPage(current - 1)}>Previous</Button>
          <Button variant="outline" size="sm" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>Next</Button>
        </div>
      </div>

      {editing && (
        <SupplierDialog supplier={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} onSaved={onChanged} />
      )}
    </div>
  );
}

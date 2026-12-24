"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@apollo/client/react";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { RequireAuth } from "@/components/require-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toDocument } from "@/lib/apollo/documents";
import { useCompanyMoney } from "@/lib/use-company-money";
import { useCompanyTime } from "@/lib/use-company-time";
import { SUPPLIER } from "../../query";
import { DataTable, type Supplier } from "../../shared";
import { SupplierDialog } from "../../supplier-dialog";
import { PayDialog } from "./pay-dialog";

type Detail = {
  supplier: Supplier;
  invoices: { id: string; number: number; lpoNumber: string; total: string; paid: string; createdAt: string }[];
  payments: { id: string; number: number; method: string; amount: string; createdAt: string }[];
};

export default function SupplierPage() {
  return (
    <RequireAuth>
      <Content />
    </RequireAuth>
  );
}

function Content() {
  const { supplierId } = useParams<{ supplierId: string }>();
  const { hasPermission } = useAuth();
  const { formatMoney } = useCompanyMoney();
  const { formatDate, timeZone } = useCompanyTime();
  const canView = hasPermission("purchases.view_purchase");
  const { data, loading, error, refetch } = useQuery<{ supplier: Detail | null }>(toDocument(SUPPLIER), {
    variables: { supplierId }, skip: !canView,
  });
  const [dialog, setDialog] = useState<"edit" | "pay" | null>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  if (!canView) return <p className="p-8 text-sm">You don&apos;t have permission to view suppliers.</p>;
  if (loading) return <p className="p-8 text-sm">Loading…</p>;
  const detail = data?.supplier;
  if (!detail) return <p className="p-8 text-sm">{error?.message ?? "Supplier not found."}</p>;
  const { supplier: s, invoices, payments } = detail;

  // Statement: invoices add to what we owe, payments reduce it. Days are in the company's timezone.
  const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  const entries = [
    ...invoices.map((i) => ({ key: i.id, at: i.createdAt, text: `Purchase #${i.number}`, debit: Number(i.total), credit: 0 })),
    ...payments.map((p) => ({ key: p.id, at: p.createdAt, text: `Payment (${p.method}) for #${p.number}`, debit: 0, credit: Number(p.amount) })),
  ].sort((a, b) => Date.parse(a.at) - Date.parse(b.at) || b.debit - a.debit);
  let running = 0;
  const statement = entries
    .map((e) => ({ ...e, day: dayKey.format(new Date(e.at)), balance: (running += e.debit - e.credit) }))
    .filter((e) => (!from || e.day >= from) && (!to || e.day <= to));

  const info = [
    ["Email", s.email], ["Mobile phone", s.phone], ["Tax identifier", s.taxIdentifier], ["Location", s.location],
    ["Payment terms", s.paymentTerms], ["Comments", s.comments],
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Link href="/dashboard/purchases" aria-label="Back"><ArrowLeft className="size-5" /></Link>
          <h1 className="text-xl font-semibold">{s.name}</h1>
        </div>
        <div className="flex w-full gap-2 *:flex-1 sm:w-auto sm:*:flex-none print:hidden">
          {hasPermission("purchases.manage_suppliers") && <Button variant="outline" onClick={() => setDialog("edit")}>Edit</Button>}
          {hasPermission("purchases.pay_supplier") && <Button onClick={() => setDialog("pay")}>Pay Multiple</Button>}
        </div>
      </div>

      <Tabs defaultValue="general">
        <div className="max-w-full overflow-x-auto print:hidden">
          <TabsList className="print:hidden">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="statement">Balance Statement</TabsTrigger>
          <TabsTrigger value="orders">Purchase Orders</TabsTrigger>
          <TabsTrigger value="payments">Payments History</TabsTrigger>
        </TabsList>
        </div>

        <TabsContent value="general" className="grid gap-4 pt-4 md:grid-cols-3">
          <div className="space-y-4 rounded-lg border p-4">
            <div>
              <p className="text-xs text-muted-foreground">Member since</p>
              <p className="font-medium">{formatDate(s.createdAt)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Balance we owe</p>
              <p className="text-2xl font-semibold">{formatMoney(s.balance)}</p>
            </div>
          </div>
          <dl className="grid gap-4 rounded-lg border p-4 sm:grid-cols-2 md:col-span-2">
            {info.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs uppercase text-muted-foreground">{label}</dt>
                <dd className="break-words">{value || "—"}</dd>
              </div>
            ))}
          </dl>
        </TabsContent>

        <TabsContent value="statement" className="space-y-3 pt-4">
          <div className="grid grid-cols-2 gap-2 sm:flex print:hidden">
            <Input className="w-full min-w-0 sm:w-44" type="date" aria-label="From" value={from} onChange={(e) => setFrom(e.target.value)} />
            <Input className="w-full min-w-0 sm:w-44" type="date" aria-label="To" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <DataTable head={["Date", "Description", "Debit", "Credit", "Balance"]} empty="Nothing in this period"
            rows={statement.map((e) => ({
              key: e.key,
              cells: [formatDate(e.at), e.text, e.debit ? formatMoney(e.debit.toFixed(2)) : "", e.credit ? formatMoney(e.credit.toFixed(2)) : "", formatMoney(e.balance.toFixed(2))],
            }))} />
        </TabsContent>

        <TabsContent value="orders" className="pt-4">
          <DataTable head={["PO", "LPO number", "Date", "Total", "Balance"]} empty="No purchase orders"
            rows={invoices.map((i) => ({
              key: i.id,
              cells: [i.number, i.lpoNumber || "—", formatDate(i.createdAt), formatMoney(i.total), formatMoney((Number(i.total) - Number(i.paid)).toFixed(2))],
            }))} />
        </TabsContent>

        <TabsContent value="payments" className="pt-4">
          <DataTable head={["Date", "PO", "Method", "Amount"]} empty="No payments yet"
            rows={payments.map((p) => ({ key: p.id, cells: [formatDate(p.createdAt), p.number, p.method, formatMoney(p.amount)] }))} />
        </TabsContent>
      </Tabs>

      {dialog === "edit" && <SupplierDialog supplier={s} onClose={() => setDialog(null)} onSaved={() => void refetch()} />}
      {dialog === "pay" && <PayDialog supplierId={s.id} invoices={invoices} onClose={() => setDialog(null)} onPaid={() => void refetch()} />}
    </div>
  );
}

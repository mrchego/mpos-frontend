"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { RequireAuth } from "@/components/require-auth";
import { Button } from "@/components/ui/button";
import { gqlFetch } from "@/lib/graphql-client";
import { formatQuantity } from "@/lib/quantity";
import { useCompanyLogo } from "@/lib/use-company-logo";
import { useCompanyMoney } from "@/lib/use-company-money";
import { InvoiceForm } from "../invoice-form";
import { INVOICE_QUERY } from "../query";
import { STATUS_LABEL, type Invoice } from "../type";
import { InvoiceActions } from "./invoice-actions";

export default function InvoicePage() {
  return (
    <RequireAuth>
      <InvoiceContent />
    </RequireAuth>
  );
}

function InvoiceContent() {
  const { invoiceId } = useParams<{ invoiceId: string }>();
  const router = useRouter();
  const { hasPermission } = useAuth();
  const { formatMoney } = useCompanyMoney();
  const { company } = useCompanyLogo();
  const canView = hasPermission("invoicing.view_invoice");
  const [invoice, setInvoice] = useState<Invoice | null | undefined>(undefined);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    if (!canView) return;
    gqlFetch<{ salesInvoice: Invoice | null }>(INVOICE_QUERY, { id: invoiceId })
      .then((d) => { setInvoice(d.salesInvoice); setVersion((v) => v + 1); })
      .catch((e: Error) => setError(e.message));
  }, [canView, invoiceId]);

  useEffect(load, [load]);

  if (!canView) return <p className="p-8 text-sm text-muted-foreground">You don&apos;t have permission to view invoices.</p>;
  if (error) return <p role="alert" className="text-sm text-destructive">{error}</p>;
  if (invoice === undefined) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (invoice === null) return <p className="text-sm">Invoice not found in this branch.</p>;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex justify-between gap-2 print:hidden">
        <Link href="/dashboard/invoices" className="text-sm underline">Back to invoices</Link>
        {invoice.status !== "draft" && <Button variant="outline" onClick={() => window.print()}>Print</Button>}
      </div>

      <article className="space-y-4 rounded-lg border p-4 text-sm sm:p-6 print:border-0 print:p-0">
        <header className="flex flex-col gap-2 sm:flex-row sm:justify-between">
          <div>
            <p className="text-lg font-semibold">{company?.name}</p>
            <h1>Invoice {invoice.number} ({STATUS_LABEL[invoice.status].toLowerCase()})</h1>
          </div>
          {invoice.issuedOn && (
            <p className="sm:text-right">Issued {invoice.issuedOn}<br />Due {invoice.dueDate}</p>
          )}
        </header>
        <address className="not-italic">
          <strong>{invoice.customerName}</strong><br />{invoice.customerPhone}
          {invoice.customerAddress && <><br />{invoice.customerAddress}</>}
          {invoice.customerTaxId && <><br />Tax ID {invoice.customerTaxId}</>}
        </address>
        {invoice.status === "void" && <p className="text-destructive">Voided: {invoice.voidReason}</p>}
        <ul className="divide-y border-y">
          {invoice.lines.map((l) => (
            <li key={l.id} className="grid grid-cols-[1fr_auto] gap-3 py-2">
              <div className="min-w-0">
                <p className="break-words">{l.description}</p>
                <p className="text-muted-foreground">{formatQuantity(l.quantity)} × {formatMoney(l.unitPrice)}</p>
              </div>
              <p className="tabular-nums">{formatMoney(l.total)}</p>
            </li>
          ))}
        </ul>
        <p className="text-right text-base font-semibold tabular-nums">Total {formatMoney(invoice.total)}</p>
        {invoice.creditNotes.map((n) => (
          <p key={n.id} className="text-right tabular-nums">
            {n.number} on {n.issuedOn}: {n.reason}, less {formatMoney(n.amount)}
          </p>
        ))}
        {invoice.creditNotes.length > 0 && (
          <p className="text-right font-semibold tabular-nums">
            Net {formatMoney(Number(invoice.total) - Number(invoice.credited))}
          </p>
        )}
        {invoice.note && <p className="text-muted-foreground">{invoice.note}</p>}
      </article>

      {invoice.status === "draft" && hasPermission("invoicing.add_invoice") && (
        <InvoiceForm key={version} invoice={invoice} onSaved={load} />
      )}
      <InvoiceActions key={`a${version}`} invoice={invoice} onChanged={load}
        onDiscarded={() => router.replace("/dashboard/invoices")} />
    </div>
  );
}

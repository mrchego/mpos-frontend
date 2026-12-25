"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

import { useAuth } from "@/components/auth-provider";
import { RequireAuth } from "@/components/require-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { gqlFetch } from "@/lib/graphql-client";
import { useCompanyMoney } from "@/lib/use-company-money";

type Customer = { id: string; name: string; phone: string; creditLimit: string; balance: string };
type Result = { success: boolean; errors?: { message: string }[] };

const LIST = `query Customers { customers { id name phone creditLimit balance } }`;
const CREATE = `mutation C($input: CreateCustomerInput!) {
  r: createCustomer(input: $input) { success errors { message } } }`;
const entry = (field: string) => `mutation E($input: CreditEntryInput!) {
  r: ${field}(input: $input) { success errors { message } } }`;

export default function CustomersPage() {
  return <RequireAuth><Customers /></RequireAuth>;
}

function Customers() {
  const { hasPermission } = useAuth();
  const { formatMoney } = useCompanyMoney();
  const [rows, setRows] = useState<Customer[] | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const canView = hasPermission("customers.view_customer");

  const load = useCallback(async () => {
    try {
      const data = await gqlFetch<{ customers: Customer[] }>(LIST, {}, { fetchPolicy: "network-only" });
      setRows(data.customers);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => { if (canView) void load(); }, [canView, load]);

  async function run(query: string, variables: Record<string, unknown>) {
    setError("");
    try {
      const { r } = await gqlFetch<{ r: Result }>(query, variables);
      if (!r.success) { setError(r.errors?.[0]?.message ?? "Failed"); return false; }
      await load();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  }

  if (!canView) return <p className="p-4">You don’t have permission to view customers.</p>;
  const shown = (rows ?? []).filter((c) => `${c.name} ${c.phone}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-4 p-4">
      <h1 className="text-2xl font-semibold">Customers</h1>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      {hasPermission("customers.manage_customer") && (
        <Form fields={["name", "phone", "creditLimit"]} labels={["Name", "Phone", "Credit limit"]}
          button="Add customer" onSubmit={(v) => run(CREATE, { input: v })} />
      )}
      <Input placeholder="Search name or phone" value={search} onChange={(e) => setSearch(e.target.value)} />
      {!rows ? <p>Loading…</p> : shown.length === 0 ? <p>No customers found.</p> : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((c) => (
            <li key={c.id} className="space-y-3 rounded-xl border p-4">
              <div>
                <p className="font-medium break-words">{c.name}</p>
                <p className="text-sm text-muted-foreground">{c.phone}</p>
              </div>
              <p className="tabular-nums">Owes {formatMoney(c.balance)} of {formatMoney(c.creditLimit)}</p>
              {([["customers.give_credit", "recordCustomerDebt", "Add debt"],
                 ["customers.receive_repayment", "recordCustomerRepayment", "Repay"]] as const)
                .filter(([perm]) => hasPermission(perm))
                .map(([, field, label]) => (
                  <Form key={field} fields={["amount", "note"]} labels={["Amount", "Note"]} button={label}
                    onSubmit={(v, requestId) => run(entry(field), { input: { ...v, customerId: c.id, requestId } })} />
                ))}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Form({ fields, labels, button, onSubmit }: {
  fields: string[]; labels: string[]; button: string;
  onSubmit: (values: Record<string, string>, requestId: string) => Promise<boolean>;
}) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  // Kept until success, so retrying after a network drop can't record twice.
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    if (await onSubmit(values, requestId)) {
      setValues({});
      setRequestId(crypto.randomUUID());
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
      {fields.map((f, i) => (
        <Input key={f} required aria-label={labels[i]} placeholder={labels[i]} className="sm:w-32 sm:flex-1"
          inputMode={f === "amount" || f === "creditLimit" ? "decimal" : undefined}
          value={values[f] ?? ""} onChange={(e) => setValues({ ...values, [f]: e.target.value })} />
      ))}
      <Button type="submit" disabled={busy}>{button}</Button>
    </form>
  );
}

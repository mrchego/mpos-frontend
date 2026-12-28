"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { runMutation } from "../customers/run-mutation";
import { CREATE_RECURRING, RECORD_EXPENSE } from "./mutation";
import type { CostCenter } from "./types";

export const CATEGORIES: Record<string, string> = {
  rent: "Rent", salaries: "Salaries", utilities: "Utilities", fuel: "Charcoal and gas",
  transport: "Transport", repairs: "Repairs", other: "Other",
};
export const METHODS: Record<string, string> = { cash: "Cash", mpesa: "M-Pesa", card: "Card", cheque: "Cheque" };
export const selectClass = "h-9 w-full rounded-md border bg-background px-2 text-sm";

const empty = { description: "", amount: "", category: "other", method: "cash", costCenterId: "", date: "" };

export function ExpenseForm({ recurring, centers, onSaved }: {
  recurring: boolean; centers: CostCenter[]; onSaved: () => void;
}) {
  const [f, setF] = useState(empty);
  const [fromTill, setFromTill] = useState(false);
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof empty) => (e: { target: { value: string } }) =>
    setF((old) => ({ ...old, [key]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const base = {
      description: f.description, amount: f.amount, category: f.category, costCenterId: f.costCenterId || null,
    };
    const message = await runMutation(
      recurring ? CREATE_RECURRING : RECORD_EXPENSE,
      { input: recurring
          ? { ...base, nextDue: f.date }
          : { ...base, method: f.method, fromTill, spentOn: f.date || null, requestId } },
      recurring ? "Monthly bill added" : "Expense recorded",
    );
    setBusy(false);
    setError(message);
    if (message) return;
    setF(empty);
    setRequestId(crypto.randomUUID());
    onSaved();
  }

  return (
    <form onSubmit={submit} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-2 lg:grid-cols-4">
      <Input required aria-label="Description" placeholder="What was it for?" value={f.description} onChange={set("description")} />
      <Input required aria-label="Amount" placeholder="Amount" type="number" inputMode="decimal" min="0" step="any" value={f.amount} onChange={set("amount")} />
      <select aria-label="Category" className={selectClass} value={f.category} onChange={set("category")}>
        {Object.entries(CATEGORIES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <select aria-label="Cost centre" className={selectClass} value={f.costCenterId} onChange={set("costCenterId")}>
        <option value="">No cost centre</option>
        {centers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      {!recurring && (
        <select aria-label="Paid by" className={selectClass} value={f.method} onChange={set("method")}>
          {Object.entries(METHODS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      )}
      {(recurring || !fromTill) && (
        <Input aria-label={recurring ? "First due date" : "Date paid"} type="date" required={recurring} value={f.date} onChange={set("date")} />
      )}
      {!recurring && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={fromTill} onChange={(e) => setFromTill(e.target.checked)} />
          Paid from the till
        </label>
      )}
      <Button type="submit" disabled={busy}>{recurring ? "Add monthly bill" : "Record expense"}</Button>
      {error && <p role="alert" className="text-sm text-destructive sm:col-span-2 lg:col-span-4">{error}</p>}
    </form>
  );
}

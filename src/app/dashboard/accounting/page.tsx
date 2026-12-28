"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { useBranch } from "@/components/branch-provider";
import { RequireAuth } from "@/components/require-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { gqlFetch } from "@/lib/graphql-client";
import { useCompanyMoney } from "@/lib/use-company-money";
import { useCompanyTime } from "@/lib/use-company-time";
import { runMutation } from "../customers/run-mutation";
import { CATEGORIES, ExpenseForm, METHODS, selectClass } from "./expense-form";
import { CREATE_COST_CENTER, PAY_RECURRING, STOP_RECURRING, VOID_EXPENSE } from "./mutation";
import { COST_CENTERS, EXPENSES, PROFIT_LOSS, RECURRING } from "./query";
import type { CostCenter, Expense, ProfitLoss, Recurring } from "./types";

const PAGE = 20;

export default function AccountingPage() {
  return <RequireAuth><Accounting /></RequireAuth>;
}

function Accounting() {
  const { hasPermission } = useAuth();
  const { activeBranch } = useBranch();
  const { formatMoney } = useCompanyMoney();
  const { formatDate } = useCompanyTime();
  const canView = hasPermission("accounting.view_expense");
  const canSetup = hasPermission("accounting.manage_setup");
  const canProfit = hasPermission("accounting.view_profit_loss");

  const [preset, setPreset] = useState("THIS_MONTH");
  const [offset, setOffset] = useState(0);
  const [expenses, setExpenses] = useState<{ items: Expense[]; totalCount: number } | null>(null);
  const [report, setReport] = useState<ProfitLoss | null>(null);
  const [centers, setCenters] = useState<CostCenter[]>([]);
  const [bills, setBills] = useState<Recurring[]>([]);
  const [center, setCenter] = useState("");
  const [method, setMethod] = useState("mpesa");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const o = { fetchPolicy: "network-only" } as const;
    const dateRange = { preset };
    try {
      if (canProfit) {
        const r = await gqlFetch<{ profitLoss: ProfitLoss }>(PROFIT_LOSS, { dateRange }, o);
        setReport(r.profitLoss);
      }
      if (canView) {
        const [e, c] = await Promise.all([
          gqlFetch<{ expensePage: { items: Expense[]; totalCount: number } }>(EXPENSES, { dateRange, limit: PAGE, offset }, o),
          gqlFetch<{ costCenters: CostCenter[] }>(COST_CENTERS, {}, o),
        ]);
        setExpenses(e.expensePage);
        setCenters(c.costCenters);
      }
      if (canSetup) {
        const r = await gqlFetch<{ recurringExpenses: Recurring[] }>(RECURRING, {}, o);
        setBills(r.recurringExpenses);
      }
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, [preset, offset, canProfit, canView, canSetup, activeBranch?.id]);
  useEffect(() => { void load(); }, [load]);

  async function act(query: string, variables: Record<string, unknown>, done: string) {
    const message = await runMutation(query, variables, done);
    if (!message) await load();
    setError(message);
  }

  if (!canView && !canProfit && !canSetup && !hasPermission("accounting.add_expense"))
    return <p className="p-4">You don’t have permission to view accounting.</p>;

  return (
    <div className="space-y-6 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Accounting</h1>
        <select aria-label="Period" className={`${selectClass} sm:w-44`} value={preset}
          onChange={(e) => { setPreset(e.target.value); setOffset(0); }}>
          <option value="TODAY">Today</option>
          <option value="THIS_WEEK">This week</option>
          <option value="THIS_MONTH">This month</option>
          <option value="LAST_MONTH">Last month</option>
          <option value="THIS_YEAR">This year</option>
        </select>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      {canProfit && report && (
        <section className="max-w-md space-y-1 tabular-nums">
          <h2 className="font-semibold">Profit and loss</h2>
          {[
            ["Sales", report.revenue], ["Cost of ingredients", report.cogs], ["Wastage", report.wastage],
            ["Gross profit", report.grossProfit], ["Expenses", report.expenses], ["Net profit", report.netProfit],
          ].map(([label, value]) => (
            <div key={label} className={`flex justify-between gap-4 ${label.endsWith("profit") ? "border-t pt-1 font-semibold" : ""}`}>
              <span>{label}</span><span>{formatMoney(value)}</span>
            </div>
          ))}
          {report.byCategory.map((c) => (
            <div key={c.category} className="flex justify-between pl-4 text-sm text-muted-foreground">
              <span>{CATEGORIES[c.category]}</span><span>{formatMoney(c.total)}</span>
            </div>
          ))}
        </section>
      )}

      {hasPermission("accounting.add_expense") && <ExpenseForm recurring={false} centers={centers} onSaved={load} />}

      {canView && expenses && (
        <section className="space-y-2">
          <h2 className="font-semibold">Expenses</h2>
          {!expenses.items.length && <p className="text-sm text-muted-foreground">No expenses in this period.</p>}
          <ul className="divide-y rounded-lg border empty:hidden">
            {expenses.items.map((x) => (
              <li key={x.id} className={`flex flex-col gap-1 p-3 sm:flex-row sm:items-center sm:justify-between ${x.voided ? "opacity-50" : ""}`}>
                <div className="min-w-0">
                  <p className="break-words font-medium">{x.description}{x.voided && " (voided)"}</p>
                  <p className="text-sm text-muted-foreground">
                    {[formatDate(x.spentOn), CATEGORIES[x.category], METHODS[x.method], x.costCenter, x.fromTill && "from till"].filter(Boolean).join(", ")}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="tabular-nums">{formatMoney(x.amount)}</span>
                  {!x.voided && hasPermission("accounting.void_expense") && (
                    <Button variant="outline" size="sm" onClick={() => {
                      const reason = window.prompt("Why are you voiding this?");
                      if (reason) void act(VOID_EXPENSE, { expenseId: x.id, reason }, "Expense voided");
                    }}>Void</Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={!offset} onClick={() => setOffset(offset - PAGE)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={offset + PAGE >= expenses.totalCount} onClick={() => setOffset(offset + PAGE)}>Next</Button>
          </div>
        </section>
      )}

      {canSetup && (
        <section className="space-y-2">
          <h2 className="font-semibold">Monthly bills</h2>
          <ExpenseForm recurring centers={centers} onSaved={load} />
          <label className="flex items-center gap-2 text-sm">Pay by
            <select className={`${selectClass} max-w-40`} value={method} onChange={(e) => setMethod(e.target.value)}>
              {Object.entries(METHODS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          {bills.map((b) => (
            <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
              <span>{b.description}, {formatMoney(b.amount)}, due {formatDate(b.nextDue)}</span>
              <span className="flex gap-2">
                <Button size="sm" onClick={() => act(PAY_RECURRING, { input: { recurringId: b.id, method, dueOn: b.nextDue, requestId: crypto.randomUUID() } }, "Payment recorded")}>Record payment</Button>
                <Button size="sm" variant="outline" onClick={() => act(STOP_RECURRING, { recurringId: b.id }, "Bill stopped")}>Stop</Button>
              </span>
            </div>
          ))}
          <div className="flex gap-2">
            <Input className="max-w-xs" aria-label="New cost centre" placeholder="New cost centre" value={center} onChange={(e) => setCenter(e.target.value)} />
            <Button variant="outline" disabled={!center.trim()} onClick={() => { void act(CREATE_COST_CENTER, { name: center }, "Cost centre added"); setCenter(""); }}>Add</Button>
          </div>
        </section>
      )}
    </div>
  );
}

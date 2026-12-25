"use client";

import { useRef, useState } from "react";
import { toast } from "react-toastify";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { MoneyInput } from "@/lib/money";
import { METHODS, TAKE_PAYMENT, orderTitle, requestId, type Method, type Order } from "@/lib/pos/sales";
import { useSalesAction } from "./use-sales";

type Props = {
  order: Order;
  decimals: number;
  money: (v: MoneyInput) => string;
  onClose: () => void;
  onPaid: () => void;
};

export function PaymentDialog({ order, decimals, money, onClose, onPaid }: Props) {
  // Work in whole minor units so 0.1 + 0.2 problems never reach the screen or the server.
  const scale = 10 ** decimals;
  const balance = Math.round(Number(order.total) * scale) - Math.round(Number(order.paid) * scale);
  const [method, setMethod] = useState<Method>("cash");
  const [amount, setAmount] = useState((balance / scale).toFixed(decimals));
  const [reference, setReference] = useState("");
  const retry = useRef<string | null>(null);
  const { run, busy } = useSalesAction();

  const given = Math.round(Number(amount) * scale);
  const change = method === "cash" ? Math.max(given - balance, 0) : 0;
  const applied = method === "cash" ? Math.min(given, balance) : given;
  const valid = applied > 0 && applied <= balance && (method !== "mpesa" || reference.trim().length >= 8);
  const edit = <T,>(set: (v: T) => void) => (v: T) => {
    retry.current = null; // a changed payment is a new request
    set(v);
  };

  const pay = async () => {
    retry.current ??= requestId();
    const done = await run(
      TAKE_PAYMENT,
      "posTakePayment",
      {
        input: {
          orderId: order.id, requestId: retry.current, method,
          amount: (applied / scale).toFixed(decimals), reference,
        },
      },
      { signed: true },
    );
    if (!done) return;
    toast.success(change ? `Paid. Give ${money(change / scale)} change.` : "Payment recorded.");
    onPaid();
  };

  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {orderTitle(order)}: {money(balance / scale)} due
          </DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {METHODS.map((m) => (
            <Button
              key={m.value}
              variant={method === m.value ? "default" : "outline"}
              aria-pressed={method === m.value}
              className="h-12"
              onClick={() => edit(setMethod)(m.value)}
            >
              {m.label}
            </Button>
          ))}
        </div>
        <label className="space-y-1 text-sm font-medium">
          {method === "cash" ? "Cash received" : "Amount"}
          <Input
            type="number" inputMode="decimal" min="0" className="h-12 text-lg"
            value={amount} onChange={(e) => edit(setAmount)(e.target.value)}
          />
        </label>
        {method !== "cash" && (
          <label className="space-y-1 text-sm font-medium">
            {method === "mpesa" ? "M-Pesa transaction code" : "Reference (optional)"}
            <Input
              className="h-12 uppercase" value={reference} maxLength={40}
              onChange={(e) => edit(setReference)(e.target.value)}
            />
          </label>
        )}
        {change > 0 && <p className="text-lg font-semibold">Change: {money(change / scale)}</p>}
        <Button size="lg" className="h-14 text-base" disabled={!valid || busy} onClick={pay}>
          {busy ? "Saving…" : `Record ${money(Math.max(applied, 0) / scale)}`}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

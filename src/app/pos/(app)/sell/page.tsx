"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { toast } from "react-toastify";

import { useMenu, useSalesAction } from "@/components/pos/use-sales";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { resolveMediaUrl } from "@/lib/media";
import { ADD_LINES, CREATE_ORDER, KINDS, requestId, type MenuItem } from "@/lib/pos/sales";

export default function SellPage() {
  // useSearchParams needs a Suspense boundary for `next build`.
  return (
    <Suspense fallback={null}>
      <Sell />
    </Suspense>
  );
}

function Sell() {
  const orderId = useSearchParams().get("order"); // set = adding to an existing tab
  const router = useRouter();
  const { menu, money, error, refresh } = useMenu();
  const { run, busy } = useSalesAction();
  const [cart, setCart] = useState<Record<string, number>>({});
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("dine_in");
  const [label, setLabel] = useState("");
  const [sheet, setSheet] = useState(false);
  const retry = useRef<string | null>(null);

  const items = menu?.items ?? [];
  const chosen = items.filter((i) => cart[i.id]);
  const count = chosen.reduce((n, i) => n + cart[i.id], 0);
  const total = chosen.reduce((n, i) => n + Number(i.price) * cart[i.id], 0); // preview; server prices it
  const term = search.trim().toLowerCase();
  const shown = items.filter((i) => i.name.toLowerCase().includes(term) || i.barcode.toLowerCase() === term);

  const change = (item: MenuItem, by: number) => {
    retry.current = null;
    setCart((c) => {
      const next = { ...c, [item.id]: Math.max(0, Math.min(999, (c[item.id] ?? 0) + by)) };
      if (!next[item.id]) delete next[item.id];
      return next;
    });
  };

  // A USB or Bluetooth scanner types the code and presses Enter.
  const scan = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    const code = e.currentTarget.value.trim().toLowerCase();
    const item = items.find((i) => i.barcode && i.barcode.toLowerCase() === code);
    if (!item) return;
    if (item.portionsLeft === 0) toast.error(`${item.name} is sold out.`);
    else change(item, 1);
    setSearch("");
  };

  const send = async () => {
    retry.current ??= requestId();
    const lines = chosen.map((i) => ({ productId: i.id, quantity: cart[i.id] }));
    const done = orderId
      ? await run(ADD_LINES, "posAddOrderLines", { input: { orderId, requestId: retry.current, lines } }, { signed: true })
      : await run(CREATE_ORDER, "posCreateOrder", { input: { requestId: retry.current, kind, label, lines } }, { signed: true });
    void refresh(); // portions left have changed
    if (!done) return;
    toast.success("Sent to the kitchen.");
    retry.current = null;
    setCart({});
    setLabel("");
    setSheet(false);
    if (orderId) router.push("/pos/tabs");
  };

  const ticket = (
    <div className="space-y-4">
      {orderId ? (
        <p className="text-sm">
          Adding to an open tab. <Link href="/pos/sell" className="underline">Start a new order instead</Link>
        </p>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-1">
            {KINDS.map((k) => (
              <Button key={k.value} variant={kind === k.value ? "default" : "outline"} aria-pressed={kind === k.value} className="h-11" onClick={() => { retry.current = null; setKind(k.value); }}>
                {k.label}
              </Button>
            ))}
          </div>
          <Input className="h-11" placeholder="Table or customer name" aria-label="Table or customer name" value={label} maxLength={80} onChange={(e) => { retry.current = null; setLabel(e.target.value); }} />
        </>
      )}
      {chosen.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Tap an item to add it.</p>
      ) : (
        <ul className="divide-y">
          {chosen.map((i) => (
            <li key={i.id} className="flex items-center gap-2 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{i.name}</p>
                <p className="text-sm text-muted-foreground">{money(Number(i.price) * cart[i.id])}</p>
              </div>
              <Button variant="outline" size="icon" className="size-11" aria-label={`One less ${i.name}`} onClick={() => change(i, -1)}><Minus className="size-4" /></Button>
              <span className="w-7 text-center tabular-nums">{cart[i.id]}</span>
              <Button variant="outline" size="icon" className="size-11" aria-label={`One more ${i.name}`} onClick={() => change(i, 1)}><Plus className="size-4" /></Button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex justify-between border-t pt-3 text-lg font-semibold">
        <span>Total</span>
        <span className="tabular-nums">{money(total)}</span>
      </div>
      <Button size="lg" className="h-14 w-full text-base" disabled={!count || busy} onClick={send}>
        {busy ? "Sending…" : "Send to kitchen"}
      </Button>
    </div>
  );

  return (
    <div className="grid gap-4 pb-20 lg:grid-cols-[1fr_22rem] lg:pb-0">
      <section className="space-y-3">
        <Input className="h-12" type="search" placeholder="Search the menu" aria-label="Search the menu" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={scan} />
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {!menu && !error && <p className="py-8 text-center text-muted-foreground">Loading the menu…</p>}
        {menu && shown.length === 0 && <p className="py-8 text-center text-muted-foreground">No items match. Add products in the back office.</p>}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {shown.map((i) => (
            <button
              key={i.id} type="button" disabled={i.portionsLeft === 0} onClick={() => change(i, 1)}
              className="relative flex min-h-24 flex-col justify-between rounded-xl border p-3 text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
            >
              {i.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={resolveMediaUrl(i.imageUrl)} alt="" loading="lazy" className="mb-2 aspect-[4/3] w-full rounded-md object-cover" />
              )}
              <span className="font-medium leading-tight">{i.name}</span>
              <span className="text-sm">{money(i.price)}</span>
              {i.portionsLeft !== null && i.portionsLeft <= 5 && (
                <span className="text-xs text-destructive">{i.portionsLeft === 0 ? "Sold out" : `${i.portionsLeft} left`}</span>
              )}
              {cart[i.id] ? (
                <span className="absolute right-2 top-2 rounded-full bg-primary px-2 text-sm text-primary-foreground">{cart[i.id]}</span>
              ) : null}
            </button>
          ))}
        </div>
      </section>

      <aside className="hidden self-start rounded-xl border p-4 lg:sticky lg:top-4 lg:block">{ticket}</aside>

      <div className="fixed inset-x-0 bottom-0 border-t bg-background p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        <Button size="lg" className="h-14 w-full text-base" onClick={() => setSheet(true)}>
          View order ({count}) {money(total)}
        </Button>
      </div>
      <Dialog open={sheet} onOpenChange={setSheet}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto lg:hidden">
          <DialogHeader><DialogTitle>Order</DialogTitle></DialogHeader>
          {ticket}
        </DialogContent>
      </Dialog>
    </div>
  );
}

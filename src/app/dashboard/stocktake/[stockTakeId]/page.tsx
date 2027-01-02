"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { useAuth } from "@/components/auth-provider";
import { RequireAuth } from "@/components/require-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { gqlFetch } from "@/lib/graphql-client";
import { CANCEL_STOCK_TAKE_MUTATION, POST_STOCK_TAKE_MUTATION, SAVE_STOCK_COUNTS_MUTATION } from "../mutation";
import { STOCK_TAKE_QUERY } from "../query";
import { STATUS_LABEL, type StockTake, type StockTakeResult } from "../type";
import { CountLine } from "./count-line";

export default function StockTakePage() {
  return (
    <RequireAuth>
      <CountSheet />
    </RequireAuth>
  );
}

function CountSheet() {
  const { stockTakeId } = useParams<{ stockTakeId: string }>();
  const { hasPermission } = useAuth();
  const canView = hasPermission("stocktake.view_stocktake");
  const canCount = hasPermission("stocktake.add_stocktake");
  const canPost = hasPermission("stocktake.post_stocktake");
  const [take, setTake] = useState<StockTake | null | undefined>(undefined);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    if (!canView) return;
    gqlFetch<{ stockTake: StockTake | null }>(STOCK_TAKE_QUERY, { id: stockTakeId })
      .then((d) => setTake(d.stockTake))
      .catch((e: Error) => setError(e.message));
  }, [canView, stockTakeId]);

  useEffect(load, [load]);

  async function run(mutation: string, input: object, done: string) {
    setBusy(true);
    setError("");
    try {
      const { r } = await gqlFetch<StockTakeResult>(mutation, { input });
      if (!r.success) return setError(r.errors?.[0]?.message ?? "That did not save.");
      toast.success(done);
      setEdits({});
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!canView) {
    return <p className="p-8 text-sm text-muted-foreground">You don&apos;t have permission to view stock takes.</p>;
  }
  if (take === null) return <p className="p-8 text-sm">Stock take not found in this branch.</p>;
  if (!take) return <p className="p-8 text-sm text-muted-foreground">{error || "Loading…"}</p>;

  const open = take.status === "draft";
  const dirty = Object.keys(edits).length;
  const counted = take.lines.filter((l) => l.countedQuantity !== null).length;
  const term = search.trim().toLowerCase();
  const lines = take.lines.filter((l) => `${l.name} ${l.code}`.toLowerCase().includes(term));

  const save = () =>
    run(SAVE_STOCK_COUNTS_MUTATION, {
      stockTakeId,
      counts: Object.entries(edits).map(([lineId, v]) => ({ lineId, countedQuantity: v === "" ? null : v })),
    }, "Counts saved");

  const post = () => {
    const skipped = take.lines.length - counted;
    if (window.confirm(`Adjust stock from ${counted} counted items? ${skipped} uncounted items stay as they are. This cannot be edited afterwards.`)) {
      run(POST_STOCK_TAKE_MUTATION, { stockTakeId }, "Stock updated");
    }
  };

  const cancel = () => {
    if (window.confirm("Cancel this count? Stock will not change.")) {
      run(CANCEL_STOCK_TAKE_MUTATION, { stockTakeId }, "Count cancelled");
    }
  };

  return (
    <div className="space-y-4">
      <Link href="/dashboard/stocktake" className="text-sm underline">Back to stock takes</Link>
      <div>
        <h1 className="text-xl font-semibold">{take.note || "Stock take"}</h1>
        <p className="text-sm text-muted-foreground">
          {STATUS_LABEL[take.status]}, {counted} of {take.lines.length} counted
        </p>
      </div>
      <Input aria-label="Search items" placeholder="Search name or code" value={search}
        onChange={(e) => setSearch(e.target.value)} />

      <ul className="divide-y rounded-lg border">
        {lines.map((line) => (
          <CountLine key={line.id} line={line} draft={edits[line.id]} editable={open && canCount} reveal={canPost}
            onChange={(value) => setEdits((current) => ({ ...current, [line.id]: value }))} />
        ))}
      </ul>

      {open && (
        <div className="sticky bottom-0 space-y-2 border-t bg-background py-3">
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            {canPost && <Button variant="ghost" disabled={busy} onClick={cancel}>Cancel count</Button>}
            {canCount && (
              <Button variant="outline" disabled={busy || dirty === 0} onClick={save}>
                Save counts{dirty > 0 && ` (${dirty})`}
              </Button>
            )}
            {canPost && (
              <Button disabled={busy || dirty > 0 || counted === 0} onClick={post}>Post stock take</Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

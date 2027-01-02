"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { RequireAuth } from "@/components/require-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { gqlFetch } from "@/lib/graphql-client";
import { START_STOCK_TAKE_MUTATION } from "./mutation";
import { STOCK_TAKES_QUERY } from "./query";
import { STATUS_LABEL, type StockTakeResult, type StockTakeSummary } from "./type";

type Page = { stockTakes: { items: StockTakeSummary[]; totalCount: number } };

export default function StockTakesPage() {
  return (
    <RequireAuth>
      <StockTakesContent />
    </RequireAuth>
  );
}

function StockTakesContent() {
  const router = useRouter();
  const { hasPermission } = useAuth();
  const canView = hasPermission("stocktake.view_stocktake");
  const canStart = hasPermission("stocktake.add_stocktake");
  const [data, setData] = useState<Page["stockTakes"] | null>(null);
  const [offset, setOffset] = useState(0);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    if (!canView) return;
    gqlFetch<Page>(STOCK_TAKES_QUERY, { offset })
      .then((d) => setData(d.stockTakes))
      .catch((e: Error) => setError(e.message));
  }, [canView, offset]);

  useEffect(load, [load]);

  async function start() {
    setSaving(true);
    setError("");
    try {
      const { r } = await gqlFetch<StockTakeResult>(START_STOCK_TAKE_MUTATION, { input: { note } });
      if (!r.success) return setError(r.errors?.[0]?.message ?? "The count did not start.");
      router.push(`/dashboard/stocktake/${r.stockTakeId}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  if (!canView) {
    return <p className="p-8 text-sm text-muted-foreground">You don&apos;t have permission to view stock takes.</p>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Stock takes</h1>

      {canStart && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input aria-label="Note" placeholder="Note, e.g. month end (optional)" value={note}
            onChange={(e) => setNote(e.target.value)} />
          <Button disabled={saving} onClick={start}>{saving ? "Starting…" : "Start count"}</Button>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {data && data.items.length === 0 && (
        <p className="text-sm text-muted-foreground">No stock takes for this branch yet.</p>
      )}

      <ul className="space-y-3">
        {data?.items.map((t) => (
          <li key={t.id}>
            <Link href={`/dashboard/stocktake/${t.id}`}
              className="flex flex-col gap-1 rounded-lg border p-4 text-sm hover:bg-muted/40 sm:flex-row sm:items-center sm:justify-between">
              <span className="font-medium">{t.note || new Date(t.createdAt).toLocaleDateString()}</span>
              <span className="text-muted-foreground">
                {STATUS_LABEL[t.status]}, {t.countedCount} of {t.lineCount} counted,{" "}
                {new Date(t.createdAt).toLocaleString()}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="flex gap-2">
        <Button variant="outline" disabled={offset === 0} onClick={() => setOffset(offset - 20)}>Newer</Button>
        <Button variant="outline" disabled={!data || offset + 20 >= data.totalCount}
          onClick={() => setOffset(offset + 20)}>Older</Button>
      </div>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { RequireAuth } from "@/components/require-auth";
import { Button } from "@/components/ui/button";
import { gqlFetch } from "@/lib/graphql-client";
import { TRANSFERS_QUERY } from "./query";
import { TransferForm } from "./transfer-form";
import type { Transfer } from "./type";

export default function TransfersPage() {
  return (
    <RequireAuth>
      <TransfersContent />
    </RequireAuth>
  );
}

function TransfersContent() {
  const { hasPermission } = useAuth();
  const canView = hasPermission("transfers.view_transfer");
  const canSend = hasPermission("transfers.add_transfer");
  const [rows, setRows] = useState<Transfer[]>([]);
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    if (!canView) return;
    gqlFetch<{ stockTransfers: Transfer[] }>(TRANSFERS_QUERY, { offset })
      .then((d) => {
        setRows(d.stockTransfers);
        setError("");
      })
      .catch((e: Error) => setError(e.message));
  }, [canView, offset]);

  useEffect(load, [load]);

  if (!canView && !canSend) {
    return <p className="p-8 text-sm text-muted-foreground">You don&apos;t have permission to view transfers.</p>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Stock transfers</h1>
      {canSend && <TransferForm onSaved={load} />}
      {canView && (
        <section className="space-y-3">
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {!error && rows.length === 0 && (
            <p className="text-sm text-muted-foreground">No transfers to show for this branch.</p>
          )}
          {rows.map((t) => (
            <article key={t.id} className="rounded-lg border p-4 text-sm">
              <div className="flex flex-col gap-1 sm:flex-row sm:justify-between">
                <p className="font-medium">{t.fromBranch} to {t.toBranch}</p>
                <time className="text-muted-foreground">{new Date(t.createdAt).toLocaleString()}</time>
              </div>
              <ul className="mt-2">
                {t.lines.map((l) => (
                  <li key={l.name}>{l.name}: {l.quantity} {l.unit}</li>
                ))}
              </ul>
              {t.note && <p className="mt-2 text-muted-foreground">{t.note}</p>}
            </article>
          ))}
          <div className="flex gap-2">
            <Button variant="outline" disabled={offset === 0} onClick={() => setOffset(offset - 20)}>Newer</Button>
            <Button variant="outline" disabled={rows.length < 20} onClick={() => setOffset(offset + 20)}>Older</Button>
          </div>
        </section>
      )}
    </div>
  );
}

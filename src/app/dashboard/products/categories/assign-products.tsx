"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { gqlFetch } from "@/lib/graphql-client";
import { runMutation } from "../../customers/run-mutation";
import { ASSIGN_CATEGORY } from "./mutation";
import { CATEGORY_PRODUCTS } from "./query";
import type { Category, CategoryProduct } from "./types";

type Page = { totalCount: number; items: CategoryProduct[] };

export function AssignProducts({ categories, onChanged }: { categories: Category[]; onChanged: () => Promise<void> }) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState<Page | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [target, setTarget] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await gqlFetch<{ products: Page }>(CATEGORY_PRODUCTS, { search: search || null }, { fetchPolicy: "network-only" });
      setPage(data.products);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [search]);

  useEffect(() => {
    setSelected([]); // never act on rows that are no longer visible
    const timer = setTimeout(() => void load(), 300);
    return () => clearTimeout(timer);
  }, [load]);

  async function assign() {
    setBusy(true);
    const message = await runMutation(ASSIGN_CATEGORY,
      { input: { productIds: selected, categoryId: target || null } }, "Products updated");
    setError(message);
    if (!message) {
      setSelected([]);
      await Promise.all([load(), onChanged()]);
    }
    setBusy(false);
  }

  return (
    <section className="space-y-3">
      <h2 className="font-semibold">Sort products into categories</h2>
      <Input aria-label="Search products" placeholder="Search by name or SKU" value={search} onChange={(e) => setSearch(e.target.value)} />
      <div className="flex flex-col gap-2 sm:flex-row">
        <select aria-label="Move to" value={target} onChange={(e) => setTarget(e.target.value)}
          className="h-9 w-full rounded-md border bg-background px-3 text-sm">
          <option value="">No category</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <Button disabled={busy || !selected.length} onClick={() => void assign()}>Move {selected.length || ""} selected</Button>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {page && !page.items.length && <p className="text-sm text-muted-foreground">No products match.</p>}
      <ul className="max-h-96 divide-y overflow-y-auto rounded-lg border empty:hidden">
        {page?.items.map((p) => (
          <li key={p.id}>
            <label className="flex cursor-pointer items-center gap-3 p-3">
              <input type="checkbox" className="size-4" checked={selected.includes(p.id)}
                onChange={(e) => setSelected((s) => e.target.checked ? [...s, p.id] : s.filter((id) => id !== p.id))} />
              <span className="min-w-0 flex-1 break-words">{p.name} <span className="text-sm text-muted-foreground">({p.sku})</span></span>
              <span className="text-sm text-muted-foreground">{p.categoryName ?? "None"}</span>
            </label>
          </li>
        ))}
      </ul>
      {page && page.totalCount > page.items.length && (
        <p className="text-sm text-muted-foreground">Showing {page.items.length} of {page.totalCount}. Search to find the rest.</p>
      )}
    </section>
  );
}

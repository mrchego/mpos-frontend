"use client";

import { useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { useConfirm } from "@/components/confirm-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { runMutation } from "../../customers/run-mutation";
import { CREATE_CATEGORY, DELETE_CATEGORY, UPDATE_CATEGORY } from "./mutation";
import type { Category } from "./types";

export function CategoryList({ categories, onChanged }: { categories: Category[]; onChanged: () => Promise<void> }) {
  const canManage = useAuth().hasPermission("products.manage_category");
  const confirm = useConfirm();
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function act(query: string, input: Record<string, unknown>, done: string) {
    setBusy(true);
    const message = await runMutation(query, { input }, done);
    setError(message);
    if (!message) {
      setName("");
      setEditing(null);
      await onChanged();
    }
    setBusy(false);
  }

  return (
    <section className="space-y-3">
      {canManage && (
        <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(e) => {
          e.preventDefault();
          void (editing
            ? act(UPDATE_CATEGORY, { categoryId: editing, name }, "Category renamed")
            : act(CREATE_CATEGORY, { name }, "Category added"));
        }}>
          <Input aria-label="Category name" placeholder="Category name, e.g. Hot drinks" value={name}
            maxLength={80} required onChange={(e) => setName(e.target.value)} />
          <Button type="submit" disabled={busy}>{editing ? "Save name" : "Add category"}</Button>
          {editing && <Button type="button" variant="outline" onClick={() => { setEditing(null); setName(""); }}>Cancel</Button>}
        </form>
      )}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {!categories.length && <p className="text-sm text-muted-foreground">No categories yet.</p>}
      <ul className="divide-y rounded-lg border empty:hidden">
        {categories.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
            <div className="min-w-0">
              <p className="break-words font-medium">{c.name}</p>
              <p className="text-sm text-muted-foreground">{c.productCount} {c.productCount === 1 ? "product" : "products"}</p>
            </div>
            {canManage && (
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => { setEditing(c.id); setName(c.name); }}>Rename</Button>
                <Button size="sm" variant="destructive" disabled={busy} onClick={async () => {
                  if (await confirm({ description: `Delete ${c.name}?`, confirmLabel: "Delete", destructive: true }))
                    await act(DELETE_CATEGORY, { categoryId: c.id }, "Category deleted");
                }}>Delete</Button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

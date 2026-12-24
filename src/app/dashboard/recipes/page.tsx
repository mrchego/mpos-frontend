"use client";

import { useState } from "react";
import { useQuery } from "@apollo/client/react";
import { toast } from "react-toastify";
import { useAuth } from "@/components/auth-provider";
import { RequireAuth } from "@/components/require-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toDocument } from "@/lib/apollo/documents";
import { gqlFetch, GraphQLError } from "@/lib/graphql-client";
import { useCompanyMoney } from "@/lib/use-company-money";
import { DELETE_RECIPE, RECIPES_QUERY } from "./query";
import { RecipeDialog } from "./recipe-dialog";
import type { Recipe, Result } from "./type";

const DOC = toDocument(RECIPES_QUERY);
const PAGE = 20;

export default function RecipesPage() {
  return (
    <RequireAuth>
      <Content />
    </RequireAuth>
  );
}

function Content() {
  const { hasPermission } = useAuth();
  const { formatMoney } = useCompanyMoney();
  const canView = hasPermission("recipes.view_recipe");
  const canAdd = hasPermission("recipes.add_recipe");
  const canChange = hasPermission("recipes.change_recipe");
  const canDelete = hasPermission("recipes.delete_recipe");
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const [editing, setEditing] = useState<Recipe | "new" | null>(null);
  const { data, loading, error, refetch } = useQuery<{ recipes: { totalCount: number; items: Recipe[] } }>(DOC, {
    variables: { search: search || null, limit: PAGE, offset },
    skip: !canView,
    fetchPolicy: "cache-and-network", // stock and cost change with every movement
  });

  if (!canView) return <div className="p-8 text-sm text-muted-foreground">You don&apos;t have permission to view recipes.</div>;

  const items = data?.recipes.items ?? [];
  const total = data?.recipes.totalCount ?? 0;
  const reload = () => {
    refetch().catch(() => undefined);
  };

  const remove = async (r: Recipe) => {
    if (!window.confirm(`Delete the recipe for ${r.productName}?`)) return;
    try {
      const { deleteRecipe } = await gqlFetch<{ deleteRecipe: Result }>(DELETE_RECIPE, { recipeId: r.id });
      if (deleteRecipe.success) reload();
      else toast.error(deleteRecipe.errors?.[0]?.message ?? "Could not delete recipe.");
    } catch (err) {
      toast.error(err instanceof GraphQLError ? err.message : "Something went wrong.");
    }
  };

  return (
    <div>
      <h1 className="text-xl font-semibold">Recipes</h1>
      <p className="mb-4 text-sm text-muted-foreground">What each product is made of, what it costs and how many you can make.</p>
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:justify-between">
        <Input className="w-full sm:max-w-xs" placeholder="Search by product…" value={search}
          onChange={(e) => { setSearch(e.target.value); setOffset(0); }} />
        {canAdd && <Button onClick={() => setEditing("new")}>New recipe</Button>}
      </div>
      {error && <p className="mb-2 text-sm text-red-600">{error.message}</p>}
      <div className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
        {items.map((r) => {
          const price = Number(r.price);
          const margin = price > 0 ? ((price - Number(r.costPerPortion)) / price) * 100 : null;
          return (
            <div key={r.id} className="flex flex-col gap-3 rounded-md border p-4 text-sm">
              <div>
                <div className="font-medium">{r.productName}</div>
                <div className="break-words text-xs text-muted-foreground">
                  {r.lines.map((l) => `${Number(l.quantity)} ${l.unit} ${l.name}`).join(", ")}
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  ["Price", formatMoney(r.price)],
                  ["Cost / portion", formatMoney(r.costPerPortion)],
                  ["Margin", margin === null ? "—" : `${margin.toFixed(1)}%`],
                  ["Can make", r.portionsAvailable],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className={label === "Can make" && !r.portionsAvailable ? "text-red-600" : ""}>{value}</dd>
                  </div>
                ))}
              </dl>
              {(canChange || canDelete) && (
                <div className="mt-auto flex justify-end gap-2">
                  {canChange && <Button variant="outline" onClick={() => setEditing(r)}>Edit</Button>}
                  {canDelete && <Button variant="ghost" onClick={() => remove(r)}>Delete</Button>}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {!items.length && (
        <p className="p-6 text-center text-sm text-muted-foreground">{loading ? "Loading…" : "No recipes yet."}</p>
      )}
      <div className="mt-3 flex justify-end gap-2">
        <Button variant="outline" disabled={offset === 0} onClick={() => setOffset(offset - PAGE)}>Previous</Button>
        <Button variant="outline" disabled={offset + PAGE >= total} onClick={() => setOffset(offset + PAGE)}>Next</Button>
      </div>
      {editing && (
        <RecipeDialog
          recipe={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); }}
        />
      )}
    </div>
  );
}

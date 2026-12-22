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
  const { data, loading, error, refetch } = useQuery<{
    recipes: { totalCount: number; items: Recipe[] };
  }>(DOC, {
    variables: { search: search || null, limit: PAGE, offset },
    skip: !canView,
    fetchPolicy: "cache-and-network", // stock and cost change with every movement
  });

  if (!canView)
    return (
      <div className="p-8 text-sm text-muted-foreground">
        You don&apos;t have permission to view recipes.
      </div>
    );

  const items = data?.recipes.items ?? [];
  const total = data?.recipes.totalCount ?? 0;
  const reload = () => {
    refetch().catch(() => undefined);
  };

  const remove = async (r: Recipe) => {
    if (!window.confirm(`Delete the recipe for ${r.productName}?`)) return;
    try {
      const { deleteRecipe } = await gqlFetch<{ deleteRecipe: Result }>(
        DELETE_RECIPE,
        { recipeId: r.id },
      );
      if (deleteRecipe.success) reload();
      else
        toast.error(
          deleteRecipe.errors?.[0]?.message ?? "Could not delete recipe.",
        );
    } catch (err) {
      toast.error(
        err instanceof GraphQLError ? err.message : "Something went wrong.",
      );
    }
  };

  return (
    <div>
      <h1 className="text-xl font-semibold">Recipes</h1>
      <p className="mb-4 text-sm text-muted-foreground">
        What each product is made of, what it costs and how many you can make.
      </p>
      <div className="mb-3 flex justify-between gap-2">
        <Input
          className="max-w-xs"
          placeholder="Search by product…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setOffset(0);
          }}
        />
        {canAdd && (
          <Button onClick={() => setEditing("new")}>New recipe</Button>
        )}
      </div>
      {error && <p className="mb-2 text-sm text-red-600">{error.message}</p>}
      <div className="overflow-x-auto rounded-md border">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left">
            <tr>
              {[
                "Product",
                "Price",
                "Cost / portion",
                "Margin",
                "Can make",
                "",
              ].map((h) => (
                <th key={h} className="p-3 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((r) => {
              const price = Number(r.price);
              const margin =
                price > 0
                  ? ((price - Number(r.costPerPortion)) / price) * 100
                  : null;
              return (
                <tr key={r.id} className="border-t">
                  <td className="p-3">
                    <div className="font-medium">{r.productName}</div>
                    <div className="text-xs text-muted-foreground">
                      {r.lines
                        .map((l) => `${Number(l.quantity)} ${l.unit} ${l.name}`)
                        .join(", ")}
                    </div>
                  </td>
                  <td className="p-3">{formatMoney(r.price)}</td>
                  <td className="p-3">{formatMoney(r.costPerPortion)}</td>
                  <td className="p-3">
                    {margin === null ? "—" : `${margin.toFixed(1)}%`}
                  </td>
                  <td
                    className={r.portionsAvailable ? "p-3" : "p-3 text-red-600"}
                  >
                    {r.portionsAvailable}
                  </td>
                  <td className="p-3 text-right whitespace-nowrap">
                    {canChange && (
                      <Button variant="ghost" onClick={() => setEditing(r)}>
                        Edit
                      </Button>
                    )}
                    {canDelete && (
                      <Button variant="ghost" onClick={() => remove(r)}>
                        Delete
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
            {!items.length && (
              <tr>
                <td
                  colSpan={6}
                  className="p-6 text-center text-muted-foreground"
                >
                  {loading ? "Loading…" : "No recipes yet."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <Button
          variant="outline"
          disabled={offset === 0}
          onClick={() => setOffset(offset - PAGE)}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          disabled={offset + PAGE >= total}
          onClick={() => setOffset(offset + PAGE)}
        >
          Next
        </Button>
      </div>
      {editing && (
        <RecipeDialog
          recipe={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
    </div>
  );
}

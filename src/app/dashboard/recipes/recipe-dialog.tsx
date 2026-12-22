"use client";

import { useState } from "react";
import { useQuery } from "@apollo/client/react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toDocument } from "@/lib/apollo/documents";
import { gqlFetch, GraphQLError } from "@/lib/graphql-client";
import { QUANTITY_STEP, quantityInputValue } from "@/lib/quantity";
import { CREATE_RECIPE, RECIPE_OPTIONS_QUERY, UPDATE_RECIPE } from "./query";
import type { Recipe, Result } from "./type";

const OPTIONS = toDocument(RECIPE_OPTIONS_QUERY);
const SELECT = "h-9 w-full rounded-md border bg-background px-2 text-sm";

type Options = {
  recipes: { items: { productId: string }[] };
  products: { items: { id: string; name: string }[] };
  rawMaterials: { items: { id: string; name: string; unit: string }[] };
};

/** Mounted only while open, so its state starts fresh each time. */
export function RecipeDialog({
  recipe,
  onClose,
  onSaved,
}: {
  recipe?: Recipe;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { data } = useQuery<Options>(OPTIONS, { fetchPolicy: "network-only" });
  const materials = data?.rawMaterials.items ?? [];
  const products = (data?.products.items ?? []).filter(
    (p) => !data?.recipes.items.some((r) => r.productId === p.id),
  );

  const [productId, setProductId] = useState(recipe?.productId ?? "");
  const [yieldQty, setYieldQty] = useState(
    recipe ? quantityInputValue(recipe.yieldQuantity) : "1",
  );
  const [lines, setLines] = useState(
    recipe?.lines.map((l) => ({
      rawMaterialId: l.rawMaterialId,
      quantity: quantityInputValue(l.quantity),
    })) ?? [{ rawMaterialId: "", quantity: "" }],
  );
  const [saving, setSaving] = useState(false);

  const setLine = (i: number, patch: Partial<(typeof lines)[number]>) =>
    setLines((all) => all.map((l, n) => (n === i ? { ...l, ...patch } : l)));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const response = await gqlFetch<{
        createRecipe?: Result;
        updateRecipe?: Result;
      }>(recipe ? UPDATE_RECIPE : CREATE_RECIPE, {
        input: { productId, yieldQuantity: yieldQty, lines },
      });
      const result = (recipe ? response.updateRecipe : response.createRecipe)!;
      if (result.success) {
        toast.success("Recipe saved.");
        onSaved();
      } else
        toast.error(result.errors?.[0]?.message ?? "Could not save recipe.");
    } catch (err) {
      toast.error(
        err instanceof GraphQLError ? err.message : "Something went wrong.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {recipe ? `Edit ${recipe.productName}` : "New recipe"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {!recipe && (
            <div>
              <Label>Product</Label>
              <select
                className={SELECT}
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                required
              >
                <option value="">Select product</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <Label>Portions one batch makes</Label>
            <Input
              type="number"
              min={QUANTITY_STEP}
              step={QUANTITY_STEP}
              value={yieldQty}
              onChange={(e) => setYieldQty(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label>Ingredients (per batch)</Label>
            {lines.map((line, i) => (
              <div key={i} className="flex items-center gap-2">
                <select
                  className={SELECT}
                  value={line.rawMaterialId}
                  onChange={(e) =>
                    setLine(i, { rawMaterialId: e.target.value })
                  }
                  required
                >
                  <option value="">Select material</option>
                  {materials.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.unit})
                    </option>
                  ))}
                </select>
                <Input
                  className="w-28"
                  type="number"
                  min={QUANTITY_STEP}
                  step={QUANTITY_STEP}
                  placeholder="Qty"
                  value={line.quantity}
                  onChange={(e) => setLine(i, { quantity: e.target.value })}
                  required
                />
                <Button
                  type="button"
                  variant="ghost"
                  disabled={lines.length === 1}
                  onClick={() =>
                    setLines((all) => all.filter((_, n) => n !== i))
                  }
                >
                  ✕
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                setLines((all) => [...all, { rawMaterialId: "", quantity: "" }])
              }
            >
              Add ingredient
            </Button>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving || !data}>
              {saving ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

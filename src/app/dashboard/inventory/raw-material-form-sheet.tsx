"use client";

// One form for create AND edit (the products screens use two near-identical sheets; here the
// two differ only by "opening stock" (create) and "unit locked" (edit), so one component
// stops them drifting apart).

import { useMemo, useState } from "react";
import { useQuery } from "@apollo/client/react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { SheetContent, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { SearchableSelect, type SelectItem } from "@/components/searchable-select";
import { useAuth } from "@/components/auth-provider";
import { gqlFetch, GraphQLError } from "@/lib/graphql-client";
import { toDocument } from "@/lib/apollo/documents";
import { useCompanyMoney } from "@/lib/use-company-money";
import { QUANTITY_STEP, UNIT_COST_STEP, UNIT_OPTIONS, quantityInputValue } from "@/lib/quantity";
import { CATEGORIES_QUERY } from "./query";
import { CREATE_RAW_MATERIAL_MUTATION, UPDATE_RAW_MATERIAL_MUTATION } from "./mutation";
import type { CategoryConnection, MutationError, RawMaterial } from "./type";

const CATEGORIES_DOC = toDocument(CATEGORIES_QUERY);
const NO_CATEGORY = "";

type Props = {
  /** Omit to create; pass a material to edit it. */
  material?: RawMaterial;
  onSaved: () => void;
};

export function RawMaterialFormSheet({ material, onSaved }: Props) {
  const editing = !!material;
  const { hasPermission } = useAuth();
  const { currency } = useCompanyMoney();
  const canSetOpening = !editing && hasPermission("inventory.adjust_stock");

  const [form, setForm] = useState({
    name: material?.name ?? "",
    code: material?.code ?? "",
    unit: material?.unit ?? "",
    categoryId: material?.category?.id ?? NO_CATEGORY,
    buyingPrice: quantityInputValue(material?.buyingPrice) || "0",
    reorderLevel: quantityInputValue(material?.reorderLevel) || "0",
    openingQuantity: "",
    openingCost: "",
    isActive: material?.isActive ?? true,
  });
  const [submitting, setSubmitting] = useState(false);

  const { data: categoryData } = useQuery<{ rawMaterialCategories: CategoryConnection }>(
    CATEGORIES_DOC,
    { variables: { limit: 200 } },
  );
  const categoryItems = useMemo<SelectItem[]>(
    () => [
      { value: NO_CATEGORY, label: "No category" },
      ...(categoryData?.rawMaterialCategories.items ?? []).map((c) => ({
        value: c.id,
        label: c.name,
      })),
    ],
    [categoryData],
  );

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));
  const onText =
    (key: "name" | "code" | "buyingPrice" | "reorderLevel" | "openingQuantity" | "openingCost") =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      set(key, e.target.value);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.unit) {
      toast.error("Choose a unit of measure.");
      return;
    }
    setSubmitting(true);
    try {
      let result: { success: boolean; errors?: MutationError[] | null };
      if (editing) {
        const data = await gqlFetch<{ updateRawMaterial: typeof result }>(
          UPDATE_RAW_MATERIAL_MUTATION,
          {
            input: {
              rawMaterialId: material.id,
              name: form.name,
              code: form.code,
              // only sent when changed: the server refuses a unit change once stock exists
              ...(form.unit !== material.unit ? { unit: form.unit } : {}),
              ...(form.categoryId
                ? { categoryId: form.categoryId }
                : { clearCategory: true }),
              buyingPrice: form.buyingPrice || "0",
              reorderLevel: form.reorderLevel || "0",
              isActive: form.isActive,
            },
          },
        );
        result = data.updateRawMaterial;
      } else {
        const data = await gqlFetch<{ createRawMaterial: typeof result }>(
          CREATE_RAW_MATERIAL_MUTATION,
          {
            input: {
              name: form.name,
              code: form.code,
              unit: form.unit,
              categoryId: form.categoryId || null,
              buyingPrice: form.buyingPrice || "0",
              reorderLevel: form.reorderLevel || "0",
              isActive: form.isActive,
              ...(canSetOpening && form.openingQuantity
                ? {
                    openingQuantity: form.openingQuantity,
                    openingCost: form.openingCost || null,
                  }
                : {}),
            },
          },
        );
        result = data.createRawMaterial;
      }
      if (result.success) {
        toast.success(editing ? "Raw material updated." : "Raw material created.");
        onSaved();
      } else {
        toast.error(result.errors?.[0]?.message ?? "Could not save raw material.");
      }
    } catch (err) {
      toast.error(err instanceof GraphQLError ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SheetContent className="w-full overflow-y-auto sm:max-w-md">
      <SheetHeader>
        <SheetTitle>{editing ? `Edit ${material.name}` : "New raw material"}</SheetTitle>
      </SheetHeader>
      <form onSubmit={handleSubmit} className="space-y-4 px-4 pb-4">
        <div>
          <Label>Name</Label>
          <Input value={form.name} onChange={onText("name")} required />
        </div>
        <div>
          <Label>Code</Label>
          <Input value={form.code} onChange={onText("code")} required />
        </div>
        <div>
          <Label>Unit of measure</Label>
          <SearchableSelect
            value={form.unit}
            onChange={(v) => set("unit", v)}
            items={UNIT_OPTIONS.map((u) => ({ value: u.value, label: u.label }))}
            placeholder="Choose a unit"
            aria-label="Unit of measure"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            {editing
              ? "The unit can't change once the material has stock history."
              : "Recipes use this unit, e.g. milk in ml, tea leaves in g."}
          </p>
        </div>
        <div>
          <Label>Category</Label>
          <SearchableSelect
            value={form.categoryId}
            onChange={(v) => set("categoryId", v)}
            items={categoryItems}
            aria-label="Category"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Buying price{currency ? ` (${currency}/${form.unit || "unit"})` : ""}</Label>
            <Input
              type="number"
              step={UNIT_COST_STEP}
              min="0"
              value={form.buyingPrice}
              onChange={onText("buyingPrice")}
            />
          </div>
          <div>
            <Label>Reorder level{form.unit ? ` (${form.unit})` : ""}</Label>
            <Input
              type="number"
              step={QUANTITY_STEP}
              min="0"
              value={form.reorderLevel}
              onChange={onText("reorderLevel")}
            />
          </div>
        </div>

        {canSetOpening && (
          <div className="space-y-3 rounded-md border p-3">
            <p className="text-sm font-medium">Opening stock (optional)</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Quantity{form.unit ? ` (${form.unit})` : ""}</Label>
                <Input
                  type="number"
                  step={QUANTITY_STEP}
                  min="0"
                  value={form.openingQuantity}
                  onChange={onText("openingQuantity")}
                />
              </div>
              <div>
                <Label>Cost per {form.unit || "unit"}</Label>
                <Input
                  type="number"
                  step={UNIT_COST_STEP}
                  min="0"
                  placeholder={form.buyingPrice}
                  value={form.openingCost}
                  onChange={onText("openingCost")}
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Cost defaults to the buying price. Later stock arrives through purchases.
            </p>
          </div>
        )}

        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={form.isActive} onCheckedChange={(v) => set("isActive", !!v)} />
          Active
        </label>

        <SheetFooter>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Saving…" : editing ? "Save" : "Create"}
          </Button>
        </SheetFooter>
      </form>
    </SheetContent>
  );
}

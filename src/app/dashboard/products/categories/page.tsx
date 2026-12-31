"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { useBranch } from "@/components/branch-provider";
import { RequireAuth } from "@/components/require-auth";
import { gqlFetch } from "@/lib/graphql-client";
import { AssignProducts } from "./assign-products";
import { CategoryList } from "./category-list";
import { PRODUCT_CATEGORIES } from "./query";
import type { Category } from "./types";

export default function CategoriesPage() {
  return <RequireAuth><Categories /></RequireAuth>;
}

function Categories() {
  const { hasPermission } = useAuth();
  const { activeBranch } = useBranch();
  const canView = hasPermission("products.view_product");
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!canView) return;
    try {
      const data = await gqlFetch<{ productCategories: Category[] }>(PRODUCT_CATEGORIES, {}, { fetchPolicy: "network-only" });
      setCategories(data.productCategories);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, [canView, activeBranch?.id]);

  useEffect(() => { void load(); }, [load]);

  if (!canView) return <p className="p-4">You don’t have permission to view products.</p>;
  return (
    <div className="space-y-4 p-4">
      <h1 className="text-2xl font-semibold">Product categories</h1>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {/* key: a branch switch resets selections and search */}
      <div key={activeBranch?.id} className="grid items-start gap-6 lg:grid-cols-2">
        <CategoryList categories={categories} onChanged={load} />
        {hasPermission("products.change_product") && <AssignProducts categories={categories} onChanged={load} />}
      </div>
    </div>
  );
}

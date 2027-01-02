"use client";

import { useState } from "react";
import {
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { gqlFetch, gqlUpload, GraphQLError } from "@/lib/graphql-client";
import { UPDATE_PRODUCT_MUTATION } from "./mutation";
import { ProductFields } from "./product-fields";
import { ManagedProduct } from "./type";
import { toast } from "react-toastify";
import { moneyInputValue } from "@/lib/money";
import { useCompanyMoney } from "@/lib/use-company-money";

export function EditProductSheet({
  product,
  onSaved,
}: {
  product: ManagedProduct;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    name: product.name,
    sku: product.sku,
    price: moneyInputValue(product.price),
    barcode: product.barcode,
    taxClass: product.taxClass,
  });
  const [file, setFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const { step, currency } = useCompanyMoney();
  const update =
    (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const variables = { input: { productId: product.id, ...form, removeImage } };
      type Result = { updateProduct: { success: boolean; errors: any[] } };
      const data = file
        ? await gqlUpload<Result>(UPDATE_PRODUCT_MUTATION, variables, { "variables.input.image": file })
        : await gqlFetch<Result>(UPDATE_PRODUCT_MUTATION, variables);
      if (data.updateProduct.success) {
        toast.success("Product updated.");
        onSaved();
      } else {
        toast.error(
          data.updateProduct.errors?.[0]?.message ??
            "Could not update product.",
        );
      }
    } catch (err) {
      toast.error(
        err instanceof GraphQLError ? err.message : "Something went wrong.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SheetContent className="w-full overflow-y-auto sm:max-w-md">
      <SheetHeader>
        <SheetTitle>Edit {product.name}</SheetTitle>
      </SheetHeader>
      <form onSubmit={handleSubmit} className="space-y-4 px-4">
        <div>
          <Label>Name</Label>
          <Input value={form.name} onChange={update("name")} />
        </div>
        <div>
          <Label>SKU</Label>
          <Input value={form.sku} onChange={update("sku")} />
        </div>
        <div>
          <Label>Price{currency ? ` (${currency})` : ""}</Label>
<Input
  type="number"
  step={step}
  min="0"
  value={form.price}
  onChange={update("price")}
/>
        </div>
        <ProductFields
          barcode={form.barcode}
          onBarcodeChange={(barcode) => setForm((f) => ({ ...f, barcode }))}
          taxClass={form.taxClass}
          onTaxClassChange={(taxClass) => setForm((f) => ({ ...f, taxClass }))}
          file={file}
          onFileChange={(f) => {
            setFile(f);
            setRemoveImage(false);
          }}
          currentUrl={removeImage ? undefined : product.image?.url}
          onRemoveCurrent={() => setRemoveImage(true)}
        />
        <SheetFooter>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Saving…" : "Save"}
          </Button>
        </SheetFooter>
      </form>
    </SheetContent>
  );
}

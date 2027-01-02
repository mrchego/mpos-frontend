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
import { CREATE_PRODUCT_MUTATION } from "./mutation";
import { ProductFields } from "./product-fields";
import { toast } from "react-toastify";
import { useCompanyMoney } from "@/lib/use-company-money";

const EMPTY = { name: "", sku: "", price: "", barcode: "", taxClass: "standard" };

export function CreateProductSheet({ onCreated }: { onCreated: () => void }) {
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const { step, currency } = useCompanyMoney();

  const update =
    (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const variables = { input: { ...form } };
      type Result = { createProduct: { success: boolean; errors: any[] } };
      const data = file
        ? await gqlUpload<Result>(CREATE_PRODUCT_MUTATION, variables, { "variables.input.image": file })
        : await gqlFetch<Result>(CREATE_PRODUCT_MUTATION, variables);
      if (data.createProduct.success) {
        toast.success("Product created.");
        setForm(EMPTY);
        setFile(null);
        onCreated();
      } else {
        toast.error(
          data.createProduct.errors?.[0]?.message ??
            "Could not create product.",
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
        <SheetTitle>New product</SheetTitle>
      </SheetHeader>
      <form onSubmit={handleSubmit} className="space-y-4 px-4">
        <div>
          <Label>Name</Label>
          <Input value={form.name} onChange={update("name")} required />
        </div>
        <div>
          <Label>SKU</Label>
          <Input value={form.sku} onChange={update("sku")} required />
        </div>
        <div>
          <Label>Price{currency ? ` (${currency})` : ""}</Label>
          <Input
            type="number"
            step={step}
            min="0"
            value={form.price}
            onChange={update("price")}
            required
          />
        </div>
        <ProductFields
          barcode={form.barcode}
          onBarcodeChange={(barcode) => setForm((f) => ({ ...f, barcode }))}
          taxClass={form.taxClass}
          onTaxClassChange={(taxClass) => setForm((f) => ({ ...f, taxClass }))}
          file={file}
          onFileChange={setFile}
        />
        <SheetFooter>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Creating…" : "Create"}
          </Button>
        </SheetFooter>
      </form>
    </SheetContent>
  );
}

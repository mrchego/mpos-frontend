"use client";

import { useState } from "react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/components/auth-provider";
import { gqlUpload, toGraphQLError } from "@/lib/graphql-client";
import { exportCsv } from "../reports/export-csv";
import { IMPORT_PRODUCTS_MUTATION } from "./mutation";
import type { ImportProductsResult } from "./type";

const TEMPLATE = [
  ["name", "sku", "price", "barcode", "tax_class", "category"],
  ["Soda 500ml", "SODA-500", 60, "6161100000001", "standard", "Drinks"],
];

export function ImportProductsDialog({
  open,
  onOpenChange,
  onImported,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImported: () => void;
}) {
  const { hasPermission } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [updateExisting, setUpdateExisting] = useState(false);
  const [preview, setPreview] = useState<ImportProductsResult | null>(null);
  const [busy, setBusy] = useState(false);

  const close = (next: boolean) => {
    if (busy) return;
    if (!next) {
      setFile(null);
      setPreview(null);
      setUpdateExisting(false);
    }
    onOpenChange(next);
  };

  const send = async (dryRun: boolean) => {
    if (!file) return;
    setBusy(true);
    try {
      const { importProducts: result } = await gqlUpload<{ importProducts: ImportProductsResult }>(
        IMPORT_PRODUCTS_MUTATION,
        { input: { dryRun, updateExisting } },
        { "variables.input.file": file },
      );
      if (result.errors?.length) {
        setPreview(null);
        toast.error(result.errors[0].message);
      } else if (result.applied) {
        toast.success(`Imported: ${result.created} new, ${result.updated} updated.`);
        onImported();
        setFile(null);
        setPreview(null);
        onOpenChange(false);
      } else {
        setPreview(result);
      }
    } catch (err) {
      toast.error(toGraphQLError(err).message);
    } finally {
      setBusy(false);
    }
  };

  const changes = preview ? preview.created + preview.updated : 0;
  const ready = !!preview && preview.rowErrors.length === 0 && changes > 0;

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Import products</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm">
          <p className="text-muted-foreground">
            Upload a CSV with up to 1,000 rows. The columns name, sku and price are required.
            In Excel, format the barcode column as Text so long codes and leading zeros survive.
          </p>
          <Button type="button" variant="link" className="h-auto p-0" onClick={() => exportCsv("products-template.csv", TEMPLATE)}>
            Download the template
          </Button>
          <Input
            type="file"
            accept=".csv,text/csv"
            aria-label="CSV file"
            disabled={busy}
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
              setPreview(null);
            }}
          />
          {hasPermission("products.change_product") && (
            <label className="flex items-start gap-2">
              <Checkbox
                checked={updateExisting}
                disabled={busy}
                onCheckedChange={(v) => {
                  setUpdateExisting(!!v);
                  setPreview(null);
                }}
              />
              <span>Update products whose SKU already exists. Blank cells keep the current value.</span>
            </label>
          )}

          {preview && (
            <div role="status" className="rounded-md border p-3">
              <p className="font-medium">
                {preview.created} new, {preview.updated} to update, {preview.skipped} already exist and will be skipped
              </p>
              {preview.newCategories.length > 0 && (
                <p className="mt-1 text-muted-foreground">New categories: {preview.newCategories.join(", ")}</p>
              )}
              {preview.rowErrors.length > 0 && (
                <>
                  <p className="mt-2 text-destructive">
                    Fix {preview.rowErrors.length} row(s) and choose the file again. Nothing has been imported.
                  </p>
                  <ul className="mt-1 max-h-48 space-y-1 overflow-y-auto">
                    {preview.rowErrors.map((r) => (
                      <li key={r.line}>Line {r.line}: {r.message}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" disabled={busy} onClick={() => close(false)}>
              Cancel
            </Button>
            <Button type="button" disabled={busy || !file} onClick={() => send(!ready)}>
              {busy ? "Working…" : ready ? `Import ${changes} products` : "Check file"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

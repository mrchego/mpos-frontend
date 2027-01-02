"use client";

import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resolveMediaUrl } from "@/lib/media";

/** Mirror of TaxClass in lrb/products/models.py. The server validates. */
export const TAX_CLASSES = [
  { value: "standard", label: "Standard rated" },
  { value: "zero_rated", label: "Zero rated" },
  { value: "exempt", label: "Exempt" },
] as const;

const MAX_MB = 5;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

type Props = {
  barcode: string;
  onBarcodeChange: (value: string) => void;
  taxClass: string;
  onTaxClassChange: (value: string) => void;
  file: File | null;
  onFileChange: (file: File | null) => void;
  currentUrl?: string;
  onRemoveCurrent?: () => void;
};

export function ProductFields(p: Props) {
  const [preview, setPreview] = useState<string>();

  useEffect(() => {
    if (!p.file) return setPreview(undefined);
    const url = URL.createObjectURL(p.file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [p.file]);

  const shown = preview ?? resolveMediaUrl(p.currentUrl);

  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!TYPES.includes(file.type) || file.size > MAX_MB * 1024 * 1024) {
      toast.error(`Choose a JPG, PNG or WebP picture under ${MAX_MB} MB.`);
      e.target.value = "";
      return;
    }
    p.onFileChange(file);
  };

  return (
    <>
      <div>
        <Label htmlFor="p-barcode">Barcode (optional)</Label>
        <Input
          id="p-barcode"
          value={p.barcode}
          maxLength={64}
          placeholder="Type or scan"
          onChange={(e) => p.onBarcodeChange(e.target.value)}
          // Scanners press Enter after the code. Don't let that save a half-filled form.
          onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
        />
      </div>
      <div>
        <Label htmlFor="p-tax">Tax class</Label>
        <select
          id="p-tax"
          className="h-9 w-full rounded-md border bg-background px-3 text-sm"
          value={p.taxClass}
          onChange={(e) => p.onTaxClassChange(e.target.value)}
        >
          {TAX_CLASSES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
      </div>
      <div>
        <Label htmlFor="p-image">Picture (optional)</Label>
        {shown && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shown} alt="" className="my-2 size-24 rounded-md border object-cover" />
        )}
        <Input id="p-image" type="file" accept={TYPES.join(",")} onChange={pick} />
        {p.currentUrl && !p.file && p.onRemoveCurrent && (
          <Button type="button" variant="ghost" size="sm" className="mt-1" onClick={p.onRemoveCurrent}>
            Remove picture
          </Button>
        )}
      </div>
    </>
  );
}

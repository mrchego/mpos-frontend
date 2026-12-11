// components/business-profile-form.tsx
//
// Self-contained: loads and saves its own five fields, so it never touches (or overwrites)
// the preferences form's state. Founder-only; render it from the company settings page.
"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { toast } from "react-toastify";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loading } from "@/components/loading";
import { SearchableSelect, type SelectItem } from "@/components/searchable-select";
import { gqlFetch, GraphQLError } from "@/lib/graphql-client";
import {
  BUSINESS_CATEGORIES_QUERY,
  BUSINESS_PROFILE_QUERY,
  UPDATE_BUSINESS_PROFILE_MUTATION,
  fromTimeInput,
  toTimeInput,
  type BusinessCategoryChoice,
  type BusinessProfile,
} from "@/lib/business";

type FormState = {
  businessCategory: string;
  taxIdentifier: string;
  profitMarginPercent: string;
  businessDayCloseTime: string; // "HH:MM"
  reportDeliveryTime: string; // "HH:MM"
};

export function BusinessProfileForm() {
  const id = useId();
  const [categories, setCategories] = useState<BusinessCategoryChoice[]>([]);
  const [form, setForm] = useState<FormState | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([
      gqlFetch<{ businessCategories: BusinessCategoryChoice[] }>(BUSINESS_CATEGORIES_QUERY),
      gqlFetch<{ companySettings: BusinessProfile }>(BUSINESS_PROFILE_QUERY),
    ])
      .then(([c, s]) => {
        setCategories(c.businessCategories);
        const p = s.companySettings;
        setForm({
          businessCategory: p.businessCategory,
          taxIdentifier: p.taxIdentifier,
          profitMarginPercent: p.profitMarginPercent,
          businessDayCloseTime: toTimeInput(p.businessDayCloseTime),
          reportDeliveryTime: toTimeInput(p.reportDeliveryTime),
        });
      })
      .catch((err) =>
        toast.error(err instanceof GraphQLError ? err.message : "Could not load business profile."),
      );
  }, []);

  const items = useMemo<SelectItem[]>(
    () => categories.map((c) => ({ value: c.value, label: c.label })),
    [categories],
  );

  if (!form) return <Loading />;

  const set = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => (f ? { ...f, [key]: e.target.value } : f));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const margin = Number(form.profitMarginPercent);
    if (!Number.isFinite(margin) || margin < 0 || margin > 100) {
      toast.error("Profit margin must be between 0 and 100.");
      return;
    }
    setSubmitting(true);
    try {
      const d = await gqlFetch<{
        updateCompanySettings: { success: boolean; errors?: { message: string }[] };
      }>(UPDATE_BUSINESS_PROFILE_MUTATION, {
        input: {
          businessCategory: form.businessCategory,
          taxIdentifier: form.taxIdentifier,
          profitMarginPercent: form.profitMarginPercent,
          businessDayCloseTime: fromTimeInput(form.businessDayCloseTime),
          reportDeliveryTime: fromTimeInput(form.reportDeliveryTime),
        },
      });
      if (d.updateCompanySettings.success) toast.success("Business profile updated.");
      else toast.error(d.updateCompanySettings.errors?.[0]?.message ?? "Could not save.");
    } catch (err) {
      toast.error(err instanceof GraphQLError ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section>
      <h2 className="text-lg font-semibold mb-4">Business profile</h2>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <Label htmlFor={`${id}-cat`}>Business category</Label>
          <SearchableSelect
            id={`${id}-cat`}
            value={form.businessCategory}
            items={items}
            onChange={(v) => setForm((f) => (f ? { ...f, businessCategory: v } : f))}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Tax identifier</Label>
            <Input
              value={form.taxIdentifier}
              onChange={set("taxIdentifier")}
              placeholder="e.g. KRA PIN"
              maxLength={50}
            />
          </div>
          <div>
            <Label>Profit margin (%)</Label>
            <Input
              type="number"
              inputMode="decimal"
              min={0}
              max={100}
              step="0.01"
              value={form.profitMarginPercent}
              onChange={set("profitMarginPercent")}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Business day closes at</Label>
            <Input type="time" value={form.businessDayCloseTime} onChange={set("businessDayCloseTime")} required />
            <p className="mt-1 text-xs text-muted-foreground">
              Sales before this time count for the previous business day. 00:00 = calendar day.
            </p>
          </div>
          <div>
            <Label>Report delivery time</Label>
            <Input type="time" value={form.reportDeliveryTime} onChange={set("reportDeliveryTime")} required />
          </div>
        </div>
        <Button type="submit" disabled={submitting}>
          {submitting ? "Saving…" : "Save business profile"}
        </Button>
      </form>
    </section>
  );
}

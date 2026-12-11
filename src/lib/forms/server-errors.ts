// lib/forms/server-errors.ts
//
// Your GraphQL mutations return `errors { message code field }`. This puts each error under the
// input it names (when `field` matches a form field), and hands back the first message that
// doesn't belong to any field so the caller can toast it or show it at form level.

import type { FieldValues, Path, UseFormReturn } from "react-hook-form";

export type ServerError = { message: string; code?: string | null; field?: string | null };

const camelCase = (s: string) => s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

export function applyServerErrors<T extends FieldValues>(
  form: UseFormReturn<T>,
  errors: ServerError[] | null | undefined,
  fallback: string,
): string | null {
  if (!errors || errors.length === 0) return fallback;

  const known = new Set(Object.keys(form.getValues()));
  let general: string | null = null;

  for (const err of errors) {
    const key = err.field ? camelCase(err.field) : null;
    if (key && known.has(key)) {
      form.setError(key as Path<T>, { type: "server", message: err.message });
    } else if (general === null) {
      general = err.message;
    }
  }
  return general;
}
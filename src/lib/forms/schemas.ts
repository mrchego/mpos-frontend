// lib/forms/schemas.ts
//
// Small, reusable zod building blocks. Every form schema is assembled from these so a rule
// (e.g. "password is at least 8 characters") lives in ONE place.
//
// THE BACKEND IS STILL THE SOURCE OF TRUTH. These rules give instant feedback; the server
// re-validates everything. Mirror its rules here, never invent stricter ones.
//
// All numeric inputs stay STRINGS ("12.50"), exactly as the forms and the GraphQL API already
// treat them (Decimal travels as a string). That avoids z.coerce, whose input/output types
// don't line up with react-hook-form's resolver typing.

import { z } from "zod";
import { checkPhone, type PhoneRequirement } from "@/lib/phone";

/** Trimmed, non-empty text with a max length. */
export const requiredText = (label: string, max = 255) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `${label} is too long (max ${max} characters).`);

/** Trimmed text that may be empty. */
export const optionalText = (max = 255) =>
  z.string().trim().max(max, `Too long (max ${max} characters).`);

export const emailField = (label = "Email") =>
  z.string().trim().min(1, `${label} is required.`).email("Enter a valid email address.");

/** Empty string is allowed; anything else must be an email. */
export const optionalEmail = z
  .string()
  .trim()
  .refine((v) => v === "" || z.string().email().safeParse(v).success, "Enter a valid email address.");

/** Reuses your existing lib/phone.ts rules, so the form and PhoneInput always agree. */
export const phoneField = (opts: { requirement?: PhoneRequirement } = {}) =>
  z.string().superRefine((value, ctx) => {
    const check = checkPhone(value, opts);
    if (!check.ok) ctx.addIssue({ code: "custom", message: check.message });
  });

export const optionalPhoneField = (opts: { requirement?: PhoneRequirement } = {}) =>
  z.string().superRefine((value, ctx) => {
    if (!value.trim()) return;
    const check = checkPhone(value, opts);
    if (!check.ok) ctx.addIssue({ code: "custom", message: check.message });
  });

/** Mirrors validate_password_strength() on the backend. NOT trimmed: spaces are legal. */
export const newPasswordField = z.string().min(8, "Password must be at least 8 characters long.");

/** Mirrors SLUG_RE in tenant_slug.py (reserved words are left to the server). */
export const slugField = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9][a-z0-9-]{1,40}[a-z0-9]$/,
    "Use 3-42 lowercase letters, numbers or hyphens (no leading/trailing hyphen).",
  );

export const percentField = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .refine((v) => Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) <= 100, {
      message: `${label} must be between 0 and 100.`,
    });

/** "HH:MM" from <input type="time">. */
export const timeField = (label: string) =>
  z.string().regex(/^\d{2}:\d{2}$/, `${label} is required.`);

/** A money amount typed as text. `decimals` = the currency's decimals (null = don't check). */
export const moneyField = (label: string, decimals: number | null = null) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .superRefine((value, ctx) => {
      const n = Number(value);
      if (!Number.isFinite(n) || n < 0) {
        ctx.addIssue({ code: "custom", message: `${label} must be 0 or more.` });
        return;
      }
      const places = value.split(".")[1]?.length ?? 0;
      if (decimals !== null && places > decimals) {
        ctx.addIssue({
          code: "custom",
          message:
            decimals === 0
              ? `${label} must be a whole number.`
              : `${label} can have at most ${decimals} decimal places.`,
        });
      }
    });

/** A File the browser handed us (guarded so importing this on the server can't crash). */
export const fileField = z
  .custom<File>((v) => typeof File !== "undefined" && v instanceof File, "Choose a file.")
  .refine((f) => f.type.startsWith("image/"), "Choose an image file.")
  .nullable();
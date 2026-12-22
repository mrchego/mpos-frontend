// lib/quantity.ts
// Pure stock-quantity formatting, the sibling of lib/money.ts.
//
// Quantities are NOT money: they have no currency and use up to 3 decimals (0.250 kg), while
// unit costs use up to 6 (KES 0.12 per ml must not be rounded to 0.12 -> 0.1). So these
// helpers never go through the currency's decimals.

export type QuantityInput = string | number | null | undefined;

const EMPTY = "—";

/** Mirror of lrb/core/units.py. The server validates; this only fills the dropdown. */
export const UNIT_OPTIONS = [
  { value: "pcs", label: "Pieces (pcs)" },
  { value: "g", label: "Grams (g)" },
  { value: "kg", label: "Kilograms (kg)" },
  { value: "ml", label: "Millilitres (ml)" },
  { value: "l", label: "Litres (l)" },
] as const;

/** Step for <input type="number"> fields holding a quantity (3 decimals). */
export const QUANTITY_STEP = "0.001";
/** Step for a cost PER UNIT (6 decimals). */
export const UNIT_COST_STEP = "0.000001";

function toNumber(value: QuantityInput): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** "1000.000" -> "1,000"; "0.250" -> "0.25". Adds the unit when given: "1,000 ml". */
export function formatQuantity(value: QuantityInput, unit?: string): string {
  const n = toNumber(value);
  if (n === null) return EMPTY;
  const text = n.toLocaleString("en", { maximumFractionDigits: 3 });
  return unit ? `${text} ${unit}` : text;
}

/** "0.120000" -> "0.12", "0.1234567" never occurs (server allows 6 places). */
export function formatUnitCost(value: QuantityInput, currency?: string): string {
  const n = toNumber(value);
  if (n === null) return EMPTY;
  const text = n.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 6 });
  return currency ? `${currency} ${text}` : text;
}

/** Value for an <input type="number"> from an API decimal string ("10.500" -> "10.5"). */
export function quantityInputValue(value: QuantityInput): string {
  const n = toNumber(value);
  return n === null ? "" : String(n);
}

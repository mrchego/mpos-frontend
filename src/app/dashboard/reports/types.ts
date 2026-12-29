export type SalesRow = {
  label: string; quantity: number; orders: number;
  revenue: string; cogs: string | null; grossProfit: string | null;
};
export type SalesReport = {
  totals: SalesRow; byDay: SalesRow[]; byHour: SalesRow[]; byProduct: SalesRow[];
  byStaff: SalesRow[]; byKind: SalesRow[]; payments: { method: string; total: string }[];
};
export type StockReport = {
  valueOnHand: string;
  byType: { movementType: string; value: string }[];
  topUsed: { name: string; unit: string; quantity: string; value: string }[];
  lowStock: { name: string; unit: string; onHand: string; reorderLevel: string }[];
};
export type DateRange = { preset: string } | { dateFrom: string; dateTo: string };

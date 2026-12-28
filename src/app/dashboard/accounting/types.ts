export type Expense = {
  id: string; category: string; description: string; amount: string; method: string;
  spentOn: string; costCenter: string | null; fromTill: boolean; voided: boolean;
};
export type CostCenter = { id: string; name: string };
export type Recurring = { id: string; description: string; amount: string; nextDue: string };
export type ProfitLoss = {
  revenue: string; cogs: string; wastage: string; grossProfit: string; expenses: string; netProfit: string;
  byCategory: { category: string; total: string }[];
};

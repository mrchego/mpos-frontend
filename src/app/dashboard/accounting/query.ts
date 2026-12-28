export const EXPENSES = `query Expenses($dateRange: DateRangeInput, $limit: Int!, $offset: Int!) {
  expensePage(dateRange: $dateRange, limit: $limit, offset: $offset) {
    totalCount items { id category description amount method spentOn costCenter fromTill voided } } }`;
export const COST_CENTERS = `query CostCenters { costCenters { id name } }`;
export const RECURRING = `query Recurring { recurringExpenses { id description amount nextDue } }`;
export const PROFIT_LOSS = `query ProfitLoss($dateRange: DateRangeInput) {
  profitLoss(dateRange: $dateRange) {
    revenue cogs wastage grossProfit expenses netProfit byCategory { category total } } }`;

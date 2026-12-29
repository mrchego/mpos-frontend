const ROW = `label quantity orders revenue cogs grossProfit`;

export const SALES_REPORT = `query SalesReport($dateRange: DateRangeInput!) {
  salesReport(dateRange: $dateRange) {
    totals { ${ROW} } byDay { ${ROW} } byHour { ${ROW} } byProduct { ${ROW} }
    byStaff { ${ROW} } byKind { ${ROW} } payments { method total } } }`;

export const STOCK_REPORT = `query StockReport($dateRange: DateRangeInput!) {
  stockReport(dateRange: $dateRange) {
    valueOnHand byType { movementType value }
    topUsed { name unit quantity value } lowStock { name unit onHand reorderLevel } } }`;

const FIELDS = `id name phone email address taxId notes isActive creditLimit balance walletBalance`;

export const CUSTOMER_PAGE = `query CustomerPage($search: String!, $owingOnly: Boolean!, $limit: Int!, $offset: Int!) {
  customerPage(search: $search, owingOnly: $owingOnly, limit: $limit, offset: $offset) {
    totalCount items { ${FIELDS} } } }`;

export const SUMMARY = `query Receivables { receivablesSummary { totalOwed overdue debtors walletHeld } }`;

export const CUSTOMER_DETAIL = `query CustomerDetail($id: ID!, $start: Date, $end: Date) {
  customer(id: $id) { ${FIELDS} }
  customerStatement(customerId: $id, start: $start, end: $end) {
    opening closing
    ageing { current days1To30 days31To60 days61To90 daysOver90 }
    rows { id date note dueDate amount balance } }
  customerWalletEntries(customerId: $id) { id createdAt note method amount } }`;

export const INVOICES_QUERY = `query SalesInvoices($status: String!, $search: String!, $offset: Int!) {
  salesInvoicePage(status: $status, search: $search, limit: 20, offset: $offset) {
    totalCount
    items { id number status customerName total credited issuedOn dueDate }
  }
}`;

export const INVOICE_STATS_QUERY = `query SalesInvoiceStats {
  salesInvoiceStats { drafts billedThisMonth creditedThisMonth }
}`;

export const INVOICE_CUSTOMERS_QUERY = `query SalesInvoiceCustomers {
  salesInvoiceCustomers { id name phone }
}`;

export const INVOICE_QUERY = `query SalesInvoice($id: ID!) {
  salesInvoice(id: $id) {
    id number status customerId customerName customerPhone customerAddress customerTaxId
    dueDays issuedOn dueDate note voidReason total credited
    lines { id description quantity unitPrice total }
    creditNotes { id number amount reason issuedOn }
  }
}`;

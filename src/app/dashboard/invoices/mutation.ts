const PAYLOAD = "success invoiceId errors { message }";

export const CREATE_INVOICE_MUTATION = `mutation CreateSalesInvoice($input: CreateSalesInvoiceInput!) {
  r: createSalesInvoice(input: $input) { ${PAYLOAD} }
}`;
export const UPDATE_INVOICE_MUTATION = `mutation UpdateSalesInvoice($input: UpdateSalesInvoiceInput!) {
  r: updateSalesInvoice(input: $input) { ${PAYLOAD} }
}`;
export const ISSUE_INVOICE_MUTATION = `mutation IssueSalesInvoice($invoiceId: ID!) {
  r: issueSalesInvoice(invoiceId: $invoiceId) { ${PAYLOAD} }
}`;
export const DISCARD_INVOICE_MUTATION = `mutation DiscardSalesInvoice($invoiceId: ID!) {
  r: discardSalesInvoice(invoiceId: $invoiceId) { ${PAYLOAD} }
}`;
export const VOID_INVOICE_MUTATION = `mutation VoidSalesInvoice($input: VoidSalesInvoiceInput!) {
  r: voidSalesInvoice(input: $input) { ${PAYLOAD} }
}`;
export const CREDIT_NOTE_MUTATION = `mutation CreateCreditNote($input: CreditNoteInput!) {
  r: createCreditNote(input: $input) { ${PAYLOAD} }
}`;

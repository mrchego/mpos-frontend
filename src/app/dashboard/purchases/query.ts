const RESULT = `success errors { message }`;

export const PURCHASES = `query Purchases {
  purchases { id number kind seller total paid priceFlag }
  suppliers { id name phone email location taxIdentifier paymentTerms comments balance createdAt }
}`;
export const MATERIALS = `query PurchaseMaterials {
  rawMaterials(limit: 200, isActive: true) { items { id name unit } }
}`;
export const RECORD = `mutation RecordPurchase($input: RecordPurchaseInput!) {
  recordPurchase(input: $input) { ${RESULT} }
}`;
export const ADD_SUPPLIER = `mutation CreateSupplier($input: CreateSupplierInput!) {
  createSupplier(input: $input) { ${RESULT} }
}`;
export const PAY = `mutation PayPurchase($purchaseId: ID!, $amount: Decimal!, $method: String!) {
  payPurchase(purchaseId: $purchaseId, amount: $amount, method: $method) { ${RESULT} }
}`;
export const SUPPLIER = `query Supplier($supplierId: ID!) {
  supplier(supplierId: $supplierId) {
    supplier { id name phone email location taxIdentifier paymentTerms comments balance createdAt }
    invoices { id number lpoNumber total paid createdAt }
    payments { id number method amount createdAt }
  }
}`;
export const UPDATE_SUPPLIER = `mutation UpdateSupplier($supplierId: ID!, $input: CreateSupplierInput!) {
  updateSupplier(supplierId: $supplierId, input: $input) { ${RESULT} }
}`;
export const DELETE_SUPPLIER = `mutation DeleteSupplier($supplierId: ID!) {
  deleteSupplier(supplierId: $supplierId) { ${RESULT} }
}`;
export const PAY_SUPPLIER = `mutation PaySupplier($supplierId: ID!, $payments: [InvoicePaymentInput!]!, $method: String!) {
  paySupplier(supplierId: $supplierId, payments: $payments, method: $method) { ${RESULT} }
}`;

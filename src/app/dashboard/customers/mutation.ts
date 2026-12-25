const RESULT = `success errors { message field }`;
const make = (name: string, type: string) =>
  `mutation ${name}($input: ${type}!) { r: ${name}(input: $input) { ${RESULT} } }`;

export const CREATE_CUSTOMER = make("createCustomer", "CreateCustomerInput");
export const UPDATE_CUSTOMER = make("updateCustomer", "UpdateCustomerInput");
export const RECORD_DEBT = make("recordCustomerDebt", "CreditEntryInput");
export const RECORD_REPAYMENT = make("recordCustomerRepayment", "CreditEntryInput");
export const DEPOSIT = make("depositToWallet", "WalletEntryInput");
export const REFUND = make("refundFromWallet", "WalletEntryInput");
export const PAY_FROM_WALLET = make("payDebtFromWallet", "PayFromWalletInput");
export const SET_ACTIVE = `mutation setCustomerActive($customerId: ID!, $isActive: Boolean!) {
  r: setCustomerActive(customerId: $customerId, isActive: $isActive) { ${RESULT} } }`;

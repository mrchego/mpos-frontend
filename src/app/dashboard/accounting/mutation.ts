const RESULT = `success errors { message field }`;
const make = (name: string, type: string) =>
  `mutation ${name}($input: ${type}!) { r: ${name}(input: $input) { ${RESULT} } }`;

export const RECORD_EXPENSE = make("recordExpense", "ExpenseInput");
export const CREATE_RECURRING = make("createRecurringExpense", "RecurringInput");
export const PAY_RECURRING = make("payRecurringExpense", "PayRecurringInput");
export const VOID_EXPENSE = `mutation voidExpense($expenseId: ID!, $reason: String!) {
  r: voidExpense(expenseId: $expenseId, reason: $reason) { ${RESULT} } }`;
export const STOP_RECURRING = `mutation stopRecurringExpense($recurringId: ID!) {
  r: stopRecurringExpense(recurringId: $recurringId) { ${RESULT} } }`;
export const CREATE_COST_CENTER = `mutation createCostCenter($name: String!) {
  r: createCostCenter(name: $name) { ${RESULT} } }`;

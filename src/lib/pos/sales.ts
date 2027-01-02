// lib/pos/sales.ts
// Documents and types for orders, payments, kitchen and shifts (the Django `sales` app).

const ORDER_FIELDS = `
  id number kind label status total paid waiter mine createdAt
  lines { id name quantity unitPrice total status note }
`;
const SHIFT_FIELDS = `
  id number openedBy openedAt closedBy closedAt note
  amounts { method opening expected counted }
`;
const PAYLOAD = `success errors { message code field } order { ${ORDER_FIELDS} }`;

export const MENU_QUERY = `query PosMenu { posMenu { currency decimals items { id name price portionsLeft barcode imageUrl } } }`;
export const ORDERS_QUERY = `query PosOrders($status: String!) { posOrders(status: $status) { ${ORDER_FIELDS} } }`;
export const KITCHEN_QUERY = `query PosKitchen { posKitchenOrders { ${ORDER_FIELDS} } }`;
export const SHIFT_QUERY = `query PosShift { posShift { ${SHIFT_FIELDS} } }`;
export const SALES_ORDERS_QUERY = `query SalesOrders($offset: Int!) { salesOrders(offset: $offset) { ${ORDER_FIELDS} } }`;
export const SALES_SHIFTS_QUERY = `query SalesShifts { salesShifts { ${SHIFT_FIELDS} } }`;

export const CREATE_ORDER = `mutation PosCreateOrder($input: CreateOrderInput!) { posCreateOrder(input: $input) { ${PAYLOAD} } }`;
export const ADD_LINES = `mutation PosAddLines($input: AddOrderLinesInput!) { posAddOrderLines(input: $input) { ${PAYLOAD} } }`;
export const CANCEL_LINE = `mutation PosCancelLine($input: CancelOrderLineInput!) { posCancelOrderLine(input: $input) { ${PAYLOAD} } }`;
export const TAKE_PAYMENT = `mutation PosPay($input: TakePaymentInput!) { posTakePayment(input: $input) { ${PAYLOAD} } }`;
export const ADVANCE_ORDER = `mutation PosAdvance($orderId: ID!, $fromStatus: String!) { posAdvanceOrder(orderId: $orderId, fromStatus: $fromStatus) { ${PAYLOAD} } }`;
export const OPEN_SHIFT = `mutation PosOpenShift($amounts: [MethodAmountInput!]!) { posOpenShift(amounts: $amounts) { ${PAYLOAD} } }`;
export const CLOSE_SHIFT = `mutation PosCloseShift($shiftId: ID!, $counted: [MethodAmountInput!]!, $note: String!) { posCloseShift(shiftId: $shiftId, counted: $counted, note: $note) { ${PAYLOAD} } }`;

export const METHODS = [
  { value: "cash", label: "Cash" },
  { value: "mpesa", label: "M-Pesa" },
  { value: "card", label: "Card" },
  { value: "cheque", label: "Cheque" },
] as const;
export type Method = (typeof METHODS)[number]["value"];

export type MenuItem = { id: string; name: string; price: string; portionsLeft: number | null; barcode: string; imageUrl: string | null };
export type Menu = { currency: string; decimals: number; items: MenuItem[] };
export type LineStatus = "new" | "preparing" | "ready" | "served" | "cancelled";
export type OrderLine = {
  id: string; name: string; quantity: number; unitPrice: string; total: string; status: LineStatus; note: string;
};
export type Order = {
  id: string; number: number; kind: string; label: string; status: "open" | "paid" | "cancelled";
  total: string; paid: string; waiter: string; mine: boolean; createdAt: string; lines: OrderLine[];
};
export type Shift = {
  id: string; number: number; openedBy: string; openedAt: string; closedBy: string | null; closedAt: string | null;
  note: string; amounts: { method: Method; opening: string; expected: string | null; counted: string | null }[];
};
export type SalesPayload = {
  success: boolean;
  errors?: { message: string; code?: string; field?: string }[] | null;
  order?: Order | null;
};

export const KINDS = [
  { value: "dine_in", label: "Dine in" },
  { value: "take_away", label: "Take away" },
  { value: "delivery", label: "Delivery" },
] as const;

export const orderTitle = (o: Order) => `#${o.number}${o.label ? ` ${o.label}` : ""}`;

/** Retry key. randomUUID only exists on https/localhost, so build one for plain-http LAN tills. */
export function requestId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

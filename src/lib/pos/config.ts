// lib/pos/config.ts
/** A signed-in POS screen locks itself after this long without a touch or key press. */
export const POS_IDLE_LOGOUT_MINUTES = 10;
export const PIN_MIN_LENGTH = 5; // mirror lrb/pos/constants.py (the server is the source of truth)
export const PIN_MAX_LENGTH = 6;

/** Everything on the POS side that is gated by a permission lives here, once. */
export const POS_PERMISSIONS = {
  sell: "pos.sell",
  takePayment: "pos.take_payment",
  viewKitchen: "pos.view_kitchen",
  manageShift: "pos.manage_shift",
  actForWaiters: "pos.act_for_waiters",
  manageDevices: "pos.manage_devices",
  manageWaitstaff: "pos.manage_waitstaff",
} as const;

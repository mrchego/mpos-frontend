// lib/pos/documents.ts
//
// Every POS GraphQL document and type. Field names are the camelCase of the Strawberry schema.

const SESSION_FIELDS = `
  userId displayName handle mode deviceId deviceName branchId branchName
  permissions canActForWaiters mustChangePin
`;
const ERR = `errors { message code field }`;

// ---- public site (platform host) ---------------------------------------------------------
export const FIND_COMPANIES_FOR_POS_QUERY = `
  query FindCompaniesForPos($identifier: String!) {
    findCompaniesForPos(identifier: $identifier) { name slug appUrl }
  }
`;

// ---- the paired browser (no sign-in) -----------------------------------------------------
export const POS_DEVICE_STATUS_QUERY = `
  query PosDeviceStatus { posDeviceStatus { paired deviceName mode branchName assignedToName } }
`;
export const POS_ROSTER_QUERY = `query PosRoster { posRoster { handle displayName } }`;
export const PAIR_POS_DEVICE_MUTATION = `
  mutation PairPosDevice($input: PairPosDeviceInput!) {
    pairPosDevice(input: $input) {
      success
      status { paired deviceName mode branchName assignedToName }
      ${ERR}
    }
  }
`;

// ---- signed-in POS session ---------------------------------------------------------------
export const POS_SESSION_QUERY = `query PosSession { posSession { ${SESSION_FIELDS} } }`;
export const POS_LOGIN_MUTATION = `
  mutation PosLogin($input: PosLoginInput!) {
    posLogin(input: $input) { success session { ${SESSION_FIELDS} } ${ERR} }
  }
`;
export const POS_LOGOUT_MUTATION = `mutation PosLogout { posLogout { success } }`;
export const CHANGE_POS_PIN_MUTATION = `
  mutation ChangePosPin($input: ChangePosPinInput!) {
    changePosPin(input: $input) { success session { ${SESSION_FIELDS} } ${ERR} }
  }
`;
export const POS_ACTING_ROSTER_QUERY = `query PosActingRoster { posActingRoster { handle displayName } }`;
export const VERIFY_ACTING_PIN_MUTATION = `
  mutation VerifyActingPin($input: VerifyActingPinInput!) {
    verifyActingPin(input: $input) { success approval { token waiterName expiresInSeconds } ${ERR} }
  }
`;

// ---- back office -------------------------------------------------------------------------
export const POS_DEVICES_QUERY = `
  query PosDevices($includeRevoked: Boolean) {
    posDevices(includeRevoked: $includeRevoked) {
      id name mode branchId branchName assignedUserId assignedUserName isActive lastSeenAt createdAt
    }
  }
`;
export const POS_WAITSTAFF_QUERY = `
  query PosWaitstaff {
    posWaitstaff { userId firstName lastName handle isActive isLocked lockedUntil mustChangePin createdAt }
  }
`;
export const CREATE_POS_PAIRING_CODE_MUTATION = `
  mutation CreatePosPairingCode($input: CreatePosPairingCodeInput!) {
    createPosPairingCode(input: $input) { success pairing { code expiresAt name mode } ${ERR} }
  }
`;
export const REVOKE_POS_DEVICE_MUTATION = `
  mutation RevokePosDevice($deviceId: ID!) { revokePosDevice(deviceId: $deviceId) { success ${ERR} } }
`;
const WAITER_FIELDS = `userId firstName lastName handle isActive isLocked lockedUntil mustChangePin createdAt`;
export const CREATE_WAITER_MUTATION = `
  mutation CreateWaiter($input: CreateWaiterInput!) {
    createWaiter(input: $input) { success waiter { ${WAITER_FIELDS} } ${ERR} }
  }
`;
export const RESET_POS_PIN_MUTATION = `
  mutation ResetPosPin($input: ResetPosPinInput!) {
    resetPosPin(input: $input) { success waiter { ${WAITER_FIELDS} } ${ERR} }
  }
`;
export const UNLOCK_POS_CREDENTIAL_MUTATION = `
  mutation UnlockPosCredential($userId: ID!) {
    unlockPosCredential(userId: $userId) { success waiter { ${WAITER_FIELDS} } ${ERR} }
  }
`;
export const SET_POS_ACCESS_ACTIVE_MUTATION = `
  mutation SetPosAccessActive($input: SetPosAccessActiveInput!) {
    setPosAccessActive(input: $input) { success waiter { ${WAITER_FIELDS} } ${ERR} }
  }
`;

// ---- types -------------------------------------------------------------------------------
export type PosMode = "station" | "personal";
export type PosDeviceStatus = {
  paired: boolean;
  deviceName: string | null;
  mode: PosMode | null;
  branchName: string | null;
  assignedToName: string | null;
};
export type PosRosterEntry = { handle: string; displayName: string };
export type PosSession = {
  userId: string;
  displayName: string;
  handle: string;
  mode: PosMode;
  deviceId: string;
  deviceName: string;
  branchId: string;
  branchName: string;
  permissions: string[];
  canActForWaiters: boolean;
  mustChangePin: boolean;
};
export type PosActingApproval = { token: string; waiterName: string; expiresInSeconds: number };
export type PosDevice = {
  id: string;
  name: string;
  mode: PosMode;
  branchId: string;
  branchName: string;
  assignedUserId: string | null;
  assignedUserName: string | null;
  isActive: boolean;
  lastSeenAt: string | null;
  createdAt: string;
};
export type PosWaiter = {
  userId: string;
  firstName: string;
  lastName: string;
  handle: string;
  isActive: boolean;
  isLocked: boolean;
  lockedUntil: string | null;
  mustChangePin: boolean;
  createdAt: string;
};
export type PosCompanyLookup = { name: string; slug: string; appUrl: string };

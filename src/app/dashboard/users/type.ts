export type ManagedUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  phone: string;
  avatar?: { url: string; name: string } | null;
  isFounder: boolean;
  isCofounder: boolean;
  hasFounderAccess: boolean;
  canLogin: boolean;
  isActive: boolean;
  isLocked: boolean;
  passwordResetRequired: boolean;
  failedLoginAttempts: number;
  lockedUntil: string | null;
  lastLogin: string | null;
  createdAt: string;
  company: { id: string; name: string } | null;
  roles: { id: string; name: string }[];
  hasCustomPermissions: boolean;
};

export type UserConnection = { items: ManagedUser[]; totalCount: number };

export type BulkActionFailure = { itemId: string; reason: string };

export type BulkUserActionResult = {
  success: boolean;
  succeededIds: string[];
  failed: BulkActionFailure[];
};

export type UserBranch = {
  id: string;
  name: string;
  code: string;
  city: string;
  phone: string;
  isPrimary: boolean;
  isActive: boolean;
};

/** Everything the single-user page shows (query: USER_DETAIL_QUERY). */
export type UserDetail = ManagedUser & {
  isEmailVerified: boolean;
  lastPasswordChange: string | null;
  dateJoined: string;
  updatedAt: string;
  hasAllBranchAccess: boolean;
  branches: UserBranch[];
};
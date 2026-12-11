export const USERS_QUERY = `
  query Users($isActive: Boolean, $canLogin: Boolean, $search: String, $created: DateRangeInput, $limit: Int, $offset: Int) {
    users(isActive: $isActive, canLogin: $canLogin, search: $search, created: $created, limit: $limit, offset: $offset) {
      totalCount
      items {
        id email firstName lastName fullName phone avatar { url name }
        isFounder isCofounder hasFounderAccess roles { id name } hasCustomPermissions canLogin isActive isLocked
        passwordResetRequired failedLoginAttempts lockedUntil
        lastLogin createdAt
        company { id name }
      }
    }
  }
`;

export const USER_DETAIL_QUERY = `
  query UserDetail($userId: ID!) {
    user(userId: $userId) {
      id email firstName lastName fullName phone
      avatar { url name }
      isFounder isCofounder hasFounderAccess
      roles { id name }
      hasCustomPermissions
      canLogin isActive isLocked lockedUntil
      passwordResetRequired failedLoginAttempts
      isEmailVerified lastPasswordChange
      dateJoined lastLogin createdAt updatedAt
      company { id name }
      hasAllBranchAccess
      branches { id name code city phone isPrimary isActive }
    }
  }
`;
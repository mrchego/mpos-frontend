const BRANCH_FIELDS = `id name code phone email city address isPrimary isActive`;

export const MY_BRANCHES_QUERY = `query MyBranches { myBranches { ${BRANCH_FIELDS} } }`;

export const BRANCHES_QUERY = `
  query Branches {
    branches { ${BRANCH_FIELDS} members { id email fullName } }
    branchAssignableUsers { id email fullName }
  }
`;

export const CREATE_BRANCH_MUTATION = `
  mutation CreateBranch($input: CreateBranchInput!) {
    createBranch(input: $input) {
      success
      branch { ${BRANCH_FIELDS} }
      errors { message code field }
    }
  }
`;

export const UPDATE_BRANCH_MUTATION = `
  mutation UpdateBranch($input: UpdateBranchInput!) {
    updateBranch(input: $input) {
      success
      branch { ${BRANCH_FIELDS} }
      errors { message code field }
    }
  }
`;

export const SET_BRANCH_ACTIVE_MUTATION = `
  mutation SetBranchActive($input: SetBranchActiveInput!) {
    setBranchActive(input: $input) {
      success
      branch { ${BRANCH_FIELDS} }
      errors { message code field }
    }
  }
`;

export const SET_PRIMARY_BRANCH_MUTATION = `
  mutation SetPrimaryBranch($input: BranchIdInput!) {
    setPrimaryBranch(input: $input) {
      success
      branch { ${BRANCH_FIELDS} }
      errors { message code field }
    }
  }
`;

export const SET_BRANCH_MEMBERS_MUTATION = `
  mutation SetBranchMembers($input: SetBranchMembersInput!) {
    setBranchMembers(input: $input) {
      success
      branch { ${BRANCH_FIELDS} members { id email fullName } }
      errors { message code field }
    }
  }
`;

export type Branch = {
  id: string;
  name: string;
  code: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  isPrimary: boolean;
  isActive: boolean;
};

export type BranchUser = { id: string; email: string; fullName: string };
export type BranchWithMembers = Branch & { members: BranchUser[] };

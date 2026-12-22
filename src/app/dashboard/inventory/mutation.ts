const ERRORS = `errors { message code field }`;
const MATERIAL = `rawMaterial { id name code unit isActive quantityOnHand }`;

export const CREATE_RAW_MATERIAL_MUTATION = `
  mutation CreateRawMaterial($input: CreateRawMaterialInput!) {
    createRawMaterial(input: $input) { success ${MATERIAL} ${ERRORS} }
  }
`;

export const UPDATE_RAW_MATERIAL_MUTATION = `
  mutation UpdateRawMaterial($input: UpdateRawMaterialInput!) {
    updateRawMaterial(input: $input) { success ${MATERIAL} ${ERRORS} }
  }
`;

export const DELETE_RAW_MATERIAL_MUTATION = `
  mutation DeleteRawMaterial($rawMaterialId: ID!) {
    deleteRawMaterial(input: { rawMaterialId: $rawMaterialId }) { success ${ERRORS} }
  }
`;

export const CREATE_CATEGORY_MUTATION = `
  mutation CreateRawMaterialCategory($input: CreateRawMaterialCategoryInput!) {
    createRawMaterialCategory(input: $input) { success category { id name } ${ERRORS} }
  }
`;

export const UPDATE_CATEGORY_MUTATION = `
  mutation UpdateRawMaterialCategory($input: UpdateRawMaterialCategoryInput!) {
    updateRawMaterialCategory(input: $input) { success category { id name } ${ERRORS} }
  }
`;

export const DELETE_CATEGORY_MUTATION = `
  mutation DeleteRawMaterialCategory($categoryId: ID!) {
    deleteRawMaterialCategory(input: { categoryId: $categoryId }) { success ${ERRORS} }
  }
`;

export const ADJUST_STOCK_MUTATION = `
  mutation AdjustStock($input: AdjustStockInput!) {
    adjustStock(input: $input) { success movement { id quantityAfter } ${ERRORS} }
  }
`;

export const REVERSE_MOVEMENT_MUTATION = `
  mutation ReverseStockMovement($input: ReverseMovementInput!) {
    reverseStockMovement(input: $input) { success movement { id } ${ERRORS} }
  }
`;

const RESULT = `success errors { message }`;
export const CREATE_CATEGORY = `mutation CreateProductCategory($input: CreateProductCategoryInput!) {
  r: createProductCategory(input: $input) { ${RESULT} } }`;
export const UPDATE_CATEGORY = `mutation UpdateProductCategory($input: UpdateProductCategoryInput!) {
  r: updateProductCategory(input: $input) { ${RESULT} } }`;
export const DELETE_CATEGORY = `mutation DeleteProductCategory($input: ProductCategoryIdInput!) {
  r: deleteProductCategory(input: $input) { ${RESULT} } }`;
export const ASSIGN_CATEGORY = `mutation AssignProductCategory($input: AssignProductCategoryInput!) {
  r: assignProductCategory(input: $input) { ${RESULT} } }`;

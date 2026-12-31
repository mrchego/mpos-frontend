export const PRODUCT_CATEGORIES = `query ProductCategories {
  productCategories { id name productCount } }`;
export const CATEGORY_PRODUCTS = `query CategoryProducts($search: String) {
  products(search: $search, limit: 50) { totalCount items { id name sku categoryName } } }`;

const MATERIAL_FIELDS = `
  id name code unit buyingPrice reorderLevel isActive createdAt
  quantityOnHand averageCost stockValue isLowStock
  category { id name }
`;

export const RAW_MATERIALS_QUERY = `
  query RawMaterials($isActive: Boolean, $search: String, $categoryId: ID, $lowStockOnly: Boolean, $limit: Int, $offset: Int) {
    rawMaterials(isActive: $isActive, search: $search, categoryId: $categoryId, lowStockOnly: $lowStockOnly, limit: $limit, offset: $offset) {
      totalCount
      items { ${MATERIAL_FIELDS} }
    }
  }
`;

// A short, id+name list for dropdowns (the movements filter).
export const RAW_MATERIAL_OPTIONS_QUERY = `
  query RawMaterialOptions {
    rawMaterials(limit: 200) { items { id name code } }
  }
`;

export const CATEGORIES_QUERY = `
  query RawMaterialCategories($search: String, $limit: Int, $offset: Int) {
    rawMaterialCategories(search: $search, limit: $limit, offset: $offset) {
      totalCount
      items { id name description createdAt }
    }
  }
`;

export const STOCK_MOVEMENTS_QUERY = `
  query StockMovements($rawMaterialId: ID, $movementType: String, $occurred: DateRangeInput, $limit: Int, $offset: Int) {
    stockMovements(rawMaterialId: $rawMaterialId, movementType: $movementType, occurred: $occurred, limit: $limit, offset: $offset) {
      totalCount
      items {
        id movementType quantity unit unitCost quantityAfter occurredAt note
        materialId materialName materialCode isReversed
      }
    }
  }
`;

export const INVENTORY_REPORT_QUERY = `
  query InventoryReport($period: DateRangeInput) {
    inventoryReport(period: $period) {
      opening purchases additions subtractions usage closing value
      rawMaterial { id name code unit category { name } }
    }
  }
`;

export const STOCK_SUMMARY_QUERY = `
  query StockSummary { stockSummary { rawMaterialCount lowStockCount stockValue } }
`;

export const STOCK_TAKES_QUERY = `query StockTakes($offset: Int!) {
  stockTakes(limit: 20, offset: $offset) {
    totalCount
    items { id status note createdAt lineCount countedCount }
  }
}`;

export const STOCK_TAKE_QUERY = `query StockTake($id: ID!) {
  stockTake(id: $id) {
    id status note createdAt postedAt
    lines { id name code unit countedQuantity expectedQuantity variance varianceValue }
  }
}`;

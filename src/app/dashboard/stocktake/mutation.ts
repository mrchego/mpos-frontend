const RESULT = "success stockTakeId errors { message }";

export const START_STOCK_TAKE_MUTATION = `mutation StartStockTake($input: StartStockTakeInput!) {
  r: startStockTake(input: $input) { ${RESULT} }
}`;

export const SAVE_STOCK_COUNTS_MUTATION = `mutation SaveStockCounts($input: SaveStockCountsInput!) {
  r: saveStockCounts(input: $input) { ${RESULT} }
}`;

export const POST_STOCK_TAKE_MUTATION = `mutation PostStockTake($input: StockTakeIdInput!) {
  r: postStockTake(input: $input) { ${RESULT} }
}`;

export const CANCEL_STOCK_TAKE_MUTATION = `mutation CancelStockTake($input: StockTakeIdInput!) {
  r: cancelStockTake(input: $input) { ${RESULT} }
}`;

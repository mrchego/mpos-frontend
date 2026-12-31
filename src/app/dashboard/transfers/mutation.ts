export const CREATE_TRANSFER_MUTATION = `
  mutation CreateStockTransfer($input: CreateStockTransferInput!) {
    r: createStockTransfer(input: $input) { success errors { message field } }
  }
`;

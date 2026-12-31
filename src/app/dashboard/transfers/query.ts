export const TRANSFERS_QUERY = `query StockTransfers($offset: Int!) {
  stockTransfers(limit: 20, offset: $offset) {
    id fromBranch toBranch note createdAt
    lines { name unit quantity }
  }
}`;

export const TRANSFER_FORM_QUERY = `query TransferForm {
  transferDestinations { id name }
  rawMaterials(isActive: true, limit: 200) { items { id name unit quantityOnHand } }
}`;

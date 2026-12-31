export type Transfer = {
  id: string;
  fromBranch: string;
  toBranch: string;
  note: string;
  createdAt: string;
  lines: { name: string; unit: string; quantity: string }[];
};

export type TransferForm = {
  transferDestinations: { id: string; name: string }[];
  rawMaterials: { items: { id: string; name: string; unit: string; quantityOnHand: string }[] };
};

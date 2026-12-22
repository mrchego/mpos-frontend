export type Recipe = {
  id: string;
  productId: string;
  productName: string;
  price: string;
  yieldQuantity: string;
  costPerPortion: string;
  portionsAvailable: number;
  lines: { rawMaterialId: string; name: string; unit: string; quantity: string; unitCost: string }[];
};

export type Result = { success: boolean; errors?: { message: string }[] | null };

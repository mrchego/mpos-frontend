export type RawMaterialCategory = {
  id: string;
  name: string;
  description: string;
  createdAt: string;
};

export type RawMaterial = {
  id: string;
  name: string;
  code: string;
  unit: string;
  buyingPrice: string;
  reorderLevel: string;
  isActive: boolean;
  quantityOnHand: string;
  averageCost: string;
  stockValue: string;
  isLowStock: boolean;
  category: { id: string; name: string } | null;
  createdAt: string;
};

export type RawMaterialConnection = { items: RawMaterial[]; totalCount: number };
export type CategoryConnection = { items: RawMaterialCategory[]; totalCount: number };

export type StockMovement = {
  id: string;
  movementType: MovementType;
  quantity: string; // signed
  unit: string;
  unitCost: string;
  quantityAfter: string;
  occurredAt: string;
  note: string;
  materialId: string | null;
  materialName: string;
  materialCode: string;
  isReversed: boolean;
};
export type StockMovementConnection = { items: StockMovement[]; totalCount: number };

export type MovementType =
  | "opening"
  | "purchase"
  | "addition"
  | "transfer_in"
  | "usage"
  | "subtraction"
  | "wastage"
  | "transfer_out"
  | "reversal";

export type InventoryReportRow = {
  rawMaterial: { id: string; name: string; code: string; unit: string; category: { name: string } | null };
  opening: string;
  purchases: string;
  additions: string;
  subtractions: string;
  usage: string;
  closing: string;
  value: string;
};

export type StockSummary = { rawMaterialCount: number; lowStockCount: number; stockValue: string };

export type MutationError = { message: string; code?: string; field?: string };
export type StockAdjustmentKind = "ADD" | "SUBTRACT" | "WASTAGE";

export type ManagedProduct = {
  id: string;
  name: string;
  sku: string;
  price: string;
  barcode: string;
  taxClass: string;
  image: { url: string } | null;
  isActive: boolean;
  createdAt: string;
};

export type ProductConnection = { items: ManagedProduct[]; totalCount: number };

export type BulkProductActionFailure = { itemId: string; reason: string };


export type BulkProductActionResult = {
  success: boolean;
  succeededIds: string[];
  failed: BulkProductActionFailure[];
};

export type ImportProductsResult = {
  success: boolean;
  applied: boolean;
  created: number;
  updated: number;
  skipped: number;
  newCategories: string[];
  rowErrors: { line: number; message: string }[];
  errors: { message: string }[] | null;
};

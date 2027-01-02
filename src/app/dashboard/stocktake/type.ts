export type StockTakeStatus = "draft" | "posted" | "cancelled";

export type StockTakeSummary = {
  id: string;
  status: StockTakeStatus;
  note: string;
  createdAt: string;
  lineCount: number;
  countedCount: number;
};

export type StockTakeLine = {
  id: string;
  name: string;
  code: string;
  unit: string;
  countedQuantity: string | null;
  expectedQuantity: string | null;
  variance: string | null;
  varianceValue: string | null;
};

export type StockTake = {
  id: string;
  status: StockTakeStatus;
  note: string;
  createdAt: string;
  postedAt: string | null;
  lines: StockTakeLine[];
};

export type StockTakeResult = {
  r: { success: boolean; stockTakeId?: string; errors?: { message: string }[] };
};

export const STATUS_LABEL: Record<StockTakeStatus, string> = {
  draft: "Counting",
  posted: "Posted",
  cancelled: "Cancelled",
};

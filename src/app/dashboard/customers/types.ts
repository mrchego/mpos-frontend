export type Customer = {
  id: string; name: string; phone: string; email: string; address: string; taxId: string; notes: string;
  isActive: boolean; creditLimit: string; balance: string; walletBalance: string;
};

export type Statement = {
  opening: string; closing: string;
  ageing: { current: string; days1To30: string; days31To60: string; days61To90: string; daysOver90: string };
  rows: { id: string; date: string; note: string; dueDate: string | null; amount: string; balance: string }[];
};

export type WalletEntry = { id: string; createdAt: string; note: string; method: string; amount: string };
export type Summary = { totalOwed: string; overdue: string; debtors: number; walletHeld: string };

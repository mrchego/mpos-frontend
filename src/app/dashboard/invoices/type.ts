export type InvoiceRow = {
  id: string; number: string; status: "draft" | "issued" | "void"; customerName: string;
  total: string; credited: string; issuedOn: string | null; dueDate: string | null;
};

export type InvoiceLine = { id: string; description: string; quantity: string; unitPrice: string; total: string };
export type CreditNote = { id: string; number: string; amount: string; reason: string; issuedOn: string };

export type Invoice = InvoiceRow & {
  customerId: string; customerPhone: string; customerAddress: string; customerTaxId: string;
  dueDays: number; note: string; voidReason: string;
  lines: InvoiceLine[]; creditNotes: CreditNote[];
};

export type InvoiceStats = { drafts: number; billedThisMonth: string; creditedThisMonth: string };
export type InvoiceCustomer = { id: string; name: string; phone: string };

export type InvoicingResult = {
  r: { success: boolean; invoiceId: string | null; errors: { message: string }[] | null };
};

export const STATUS_LABEL = { draft: "Draft", issued: "Issued", void: "Void" } as const;
export const SELECT = "h-9 w-full min-w-0 rounded-md border bg-background px-3 text-sm";

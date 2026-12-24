"use client";

import type { ReactNode } from "react";
import { toast } from "react-toastify";


export type Result = { success: boolean; errors: { message: string }[] };
export type Supplier = {
  id: string; name: string; phone: string; email: string; location: string;
  taxIdentifier: string; paymentTerms: string; comments: string; balance: string; createdAt: string;
};

export async function report(request: Promise<Result | undefined>): Promise<boolean> {
  try {
    const result = await request;
    if (result?.success) {
      toast.success("Saved");
      return true;
    }
    toast.error(result?.errors[0]?.message ?? "Failed");
  } catch (e) {
    toast.error(e instanceof Error ? e.message : "Failed");
  }
  return false;
}

export function DataTable({ head, rows, empty }: { head: string[]; rows: { key: string; cells: ReactNode[] }[]; empty: string }) {
  return (
    <div className="sm:overflow-x-auto sm:rounded-lg sm:border">
      <table className="block w-full text-sm sm:table">
        <thead className="hidden bg-muted/50 text-left sm:table-header-group">
          <tr>{head.map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody className="block space-y-3 sm:table-row-group sm:space-y-0">
          {rows.map((r) => (
            <tr key={r.key} className="block rounded-lg border p-1 sm:table-row sm:rounded-none sm:border-0 sm:border-t sm:p-0">
              {r.cells.map((c, i) => (
                <td key={i} className="flex items-center justify-between gap-4 px-3 py-2 sm:table-cell sm:p-3">
                  <span className="shrink-0 text-muted-foreground sm:hidden">{head[i]}</span>
                  <div className="min-w-0 break-words text-right sm:text-left">{c}</div>
                </td>
              ))}
            </tr>
          ))}
          {!rows.length && (
            <tr className="block rounded-lg border sm:table-row sm:border-0">
              <td colSpan={head.length} className="block p-10 text-center text-muted-foreground sm:table-cell">{empty}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

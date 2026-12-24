"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import { useAuth } from "@/components/auth-provider";
import { RequireAuth } from "@/components/require-auth";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toDocument } from "@/lib/apollo/documents";
import { useCompanyMoney } from "@/lib/use-company-money";
import { PurchaseForm } from "./purchase-form";
import { PAY, PURCHASES } from "./query";
import { DataTable, report, type Result, type Supplier } from "./shared";
import { SuppliersTab } from "./suppliers-tab";

type Data = {
  purchases: { id: string; number: number; kind: string; seller: string; total: string; paid: string; priceFlag: boolean }[];
  suppliers: Supplier[];
};

export default function PurchasesPage() {
  return (
    <RequireAuth>
      <Content />
    </RequireAuth>
  );
}

function Content() {
  const { hasPermission } = useAuth();
  const { formatMoney } = useCompanyMoney();
  const canView = hasPermission("purchases.view_purchase");
  const { data, error, refetch } = useQuery<Data>(toDocument(PURCHASES), { skip: !canView });
  const [pay, { loading: paying }] = useMutation<{ payPurchase: Result }>(toDocument(PAY));
  const canRecord = hasPermission("purchases.add_purchase") || hasPermission("purchases.add_quick_purchase");
  const reload = () => void (canView && refetch());

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Purchases</h1>
      {error && <p className="text-sm text-destructive">{error.message}</p>}
      <Tabs defaultValue={canView ? "purchases" : "new"}>
        <div className="max-w-full overflow-x-auto print:hidden">
          <TabsList>
          {canView && <TabsTrigger value="purchases">Purchases</TabsTrigger>}
          {canRecord && <TabsTrigger value="new">New purchase</TabsTrigger>}
          {canView && <TabsTrigger value="suppliers">Suppliers</TabsTrigger>}
        </TabsList>
        </div>
        <TabsContent value="purchases" className="pt-4">
          <DataTable
            head={["#", "Seller", "Type", "Total", "Balance", ""]}
            empty="No purchases yet"
            rows={(data?.purchases ?? []).map((p) => {
              const due = (Number(p.total) - Number(p.paid)).toFixed(2);
              return {
                key: p.id,
                cells: [
                  p.number, p.seller || "Market",
                  `${p.kind === "lpo" ? "LPO" : "Quick"}${p.priceFlag ? " ⚠ high price" : ""}`,
                  formatMoney(p.total), formatMoney(due),
                  Number(due) > 0 && hasPermission("purchases.pay_supplier") && (
                    <Button size="sm" variant="outline" disabled={paying}
                      onClick={async () => {
                        if (await report(pay({ variables: { purchaseId: p.id, amount: due, method: "cash" } }).then((r) => r.data?.payPurchase))) reload();
                      }}>
                      Pay balance in cash
                    </Button>
                  ),
                ],
              };
            })}
          />
        </TabsContent>
        <TabsContent value="new" className="pt-4">
          {canRecord && <PurchaseForm suppliers={data?.suppliers ?? []} onSaved={reload} />}
        </TabsContent>
        <TabsContent value="suppliers" className="pt-4">
          <SuppliersTab suppliers={data?.suppliers ?? []} onChanged={reload} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

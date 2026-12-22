"use client";

import { useState } from "react";
import { useQuery } from "@apollo/client/react";
import { AlertTriangle, Boxes, Wallet } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { RequireAuth } from "@/components/require-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toDocument } from "@/lib/apollo/documents";
import { useCompanyMoney } from "@/lib/use-company-money";
import { CategoriesTab } from "./categories-tab";
import { MovementsTab } from "./movements-tab";
import { RawMaterialsTab } from "./raw-materials-tab";
import { ReportTab } from "./report-tab";
import { STOCK_SUMMARY_QUERY } from "./query";
import type { StockSummary } from "./type";

const SUMMARY_DOC = toDocument(STOCK_SUMMARY_QUERY);

export default function InventoryPage() {
  return (
    <RequireAuth>
      <InventoryPageContent />
    </RequireAuth>
  );
}

function InventoryPageContent() {
  const { hasPermission } = useAuth();
  const { formatMoney } = useCompanyMoney();

  // Same split as the server: materials + categories vs. the ledger (movements, report).
  const canViewMaterials = hasPermission("inventory.view_rawmaterial");
  const canViewStock = hasPermission("inventory.view_stock");

  // Hooks run on every render, so this sits ABOVE the early return; `skip` = no request
  // without permission.
  const { data, refetch } = useQuery<{ stockSummary: StockSummary }>(SUMMARY_DOC, {
    skip: !canViewMaterials,
  });
  const summary = data?.stockSummary;
  const refreshSummary = () => {
    refetch().catch(() => undefined);
  };

  const [tab, setTab] = useState(canViewMaterials ? "materials" : "movements");

  if (!canViewMaterials && !canViewStock) {
    return (
      <div className="p-8 text-sm text-muted-foreground">
        You don&apos;t have permission to view inventory.
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-semibold">Inventory</h1>
        <p className="text-sm text-muted-foreground">
          Raw materials and every stock movement for the active branch. Actions are limited to your
          assigned permissions.
        </p>
      </div>

      {canViewMaterials && (
        <div className="mb-6 grid gap-3 sm:grid-cols-3">
          <SummaryCard icon={Boxes} title="Raw materials" value={summary?.rawMaterialCount} />
          <SummaryCard
            icon={AlertTriangle}
            title="Low stock"
            value={summary?.lowStockCount}
            alert={!!summary && summary.lowStockCount > 0}
          />
          <SummaryCard
            icon={Wallet}
            title="Stock value"
            value={summary ? formatMoney(summary.stockValue) : undefined}
          />
        </div>
      )}

      <Tabs value={tab} onValueChange={(v) => setTab(String(v))} className="w-full">
        <div className="overflow-x-auto">
          <TabsList className="w-max min-w-full sm:w-auto">
            {canViewMaterials && <TabsTrigger value="materials">Raw materials</TabsTrigger>}
            {canViewMaterials && <TabsTrigger value="categories">Categories</TabsTrigger>}
            {canViewStock && <TabsTrigger value="movements">Movements</TabsTrigger>}
            {canViewStock && <TabsTrigger value="report">Inventory report</TabsTrigger>}
          </TabsList>
        </div>

        {canViewMaterials && (
          <TabsContent value="materials" className="mt-4">
            <RawMaterialsTab onChanged={refreshSummary} />
          </TabsContent>
        )}
        {canViewMaterials && (
          <TabsContent value="categories" className="mt-4">
            <CategoriesTab />
          </TabsContent>
        )}
        {canViewStock && (
          <TabsContent value="movements" className="mt-4">
            <MovementsTab onChanged={refreshSummary} />
          </TabsContent>
        )}
        {canViewStock && (
          <TabsContent value="report" className="mt-4">
            <ReportTab />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

function SummaryCard({
  icon: Icon,
  title,
  value,
  alert,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  value: string | number | undefined;
  alert?: boolean;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className={alert ? "h-4 w-4 text-red-600" : "h-4 w-4 text-muted-foreground"} />
      </CardHeader>
      <CardContent>
        <div className={alert ? "text-2xl font-semibold text-red-600" : "text-2xl font-semibold"}>
          {value ?? "—"}
        </div>
      </CardContent>
    </Card>
  );
}

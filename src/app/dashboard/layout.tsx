// app/dashboard/layout.tsx
import { RequireAuth } from "@/components/require-auth";
import { CompanyProvider } from "@/components/company-provider";
import { BranchProvider } from "@/components/branch-provider";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { DashboardNavbar } from "@/components/dashboard-navbar";
import { ClockProvider } from "@/components/clock-provider";
import { BrandTheme } from "@/components/brand-theme";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RequireAuth>
      <ClockProvider>
        <CompanyProvider>
          <BrandTheme />
          <BranchProvider>
            <SidebarProvider>
              <AppSidebar />
              <SidebarInset className="min-w-0">
                <DashboardNavbar />
                <main className="flex-1 overflow-auto p-4 sm:p-6">
                  {children}
                </main>
              </SidebarInset>
            </SidebarProvider>
          </BranchProvider>
        </CompanyProvider>
      </ClockProvider>
    </RequireAuth>
  );
}

// app/pos/(app)/layout.tsx
//
// Everything signed-in lives under here. The (app) folder is a route group: it adds this
// layout without adding "(app)" to the address, so the pages stay at /pos/sell, /pos/tabs ...
import type { ReactNode } from "react";

import { ActingApprovalProvider } from "@/components/pos/acting-approval-provider";
import { PosShell } from "@/components/pos/pos-shell";
import { RequirePosSession } from "@/components/pos/require-pos-session";

export default function PosAppLayout({ children }: { children: ReactNode }) {
  return (
    <RequirePosSession>
      <ActingApprovalProvider>
        <PosShell>{children}</PosShell>
      </ActingApprovalProvider>
    </RequirePosSession>
  );
}

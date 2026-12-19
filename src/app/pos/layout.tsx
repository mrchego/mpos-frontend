// app/pos/layout.tsx
//
// The point of sale is its own world: none of the back-office providers (company, branch,
// sidebar) are mounted here, because a POS session is not allowed to read that data.
import type { Metadata } from "next";
import type { ReactNode } from "react";

import { PosAuthProvider } from "@/components/pos/pos-auth-provider";

export const metadata: Metadata = { title: "Point of sale" };

export default function PosLayout({ children }: { children: ReactNode }) {
  return <PosAuthProvider>{children}</PosAuthProvider>;
}

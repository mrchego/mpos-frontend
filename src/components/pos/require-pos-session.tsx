// components/pos/require-pos-session.tsx
"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { Loading } from "@/components/loading";
import { usePosAuth } from "./pos-auth-provider";

/** POS twin of RequireAuth: not paired -> pair; not signed in -> sign in; must change PIN -> do it. */
export function RequirePosSession({ children }: { children: ReactNode }) {
  const { session, loading, unpaired } = usePosAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (unpaired) router.replace("/pos/pair");
    else if (!session) router.replace("/pos/login");
    else if (session.mustChangePin) router.replace("/pos/change-pin");
  }, [loading, unpaired, session, router]);

  if (loading) return <Loading />;
  if (!session || session.mustChangePin) return null;
  return <>{children}</>;
}

// components/branch-provider.tsx
"use client";

import {
  createContext,
  Fragment,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { useAuth } from "@/components/auth-provider";
import { gqlFetch, clearGraphQLCache } from "@/lib/graphql-client";
import { getActiveBranchId, setActiveBranchId } from "@/lib/branch-store";
import { MY_BRANCHES_QUERY, type Branch } from "@/lib/branch-queries";
import { Loading } from "@/components/loading";

type BranchContextValue = {
  /** Branches this person may work in (founders: all active ones). */
  branches: Branch[];
  /** The branch every request currently runs in. */
  activeBranch: Branch | null;
  switchBranch: (id: string) => void;
  /** Re-read the list (after the founder adds, renames or deactivates a branch). */
  refetchBranches: () => Promise<void>;
};

const BranchContext = createContext<BranchContextValue | null>(null);

/**
 * Mount inside <CompanyProvider>, around the dashboard content.
 *
 * - Loads the branches this user may enter and picks the active one (last choice if it is
 *   still allowed, otherwise the first = the primary branch).
 * - Children render only after the choice is made, so no request ever goes out without it.
 * - Switching branch remounts everything below (key) and clears the Apollo cache, so a page can
 *   never keep showing the previous branch's rows.
 */
export function BranchProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await gqlFetch<{ myBranches: Branch[] }>(MY_BRANCHES_QUERY);
      const list = data.myBranches;
      const wanted = getActiveBranchId();
      const next = list.find((b) => b.id === wanted)?.id ?? list[0]?.id ?? null;
      setActiveBranchId(next);
      setBranches(list);
      setActiveId(next);
    } catch {
      setActiveBranchId(null);
      setBranches([]);
      setActiveId(null);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    (async () => {
      await load();
      if (alive) setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, [user, load]);

  const switchBranch = useCallback(
    (id: string) => {
      if (id === activeId || !branches.some((b) => b.id === id)) return;
      setActiveBranchId(id); // header is updated BEFORE anything refetches
      // Clear BEFORE the remount, so the new tree can never read the previous branch's rows.
      void clearGraphQLCache().finally(() => setActiveId(id));
    },
    [activeId, branches],
  );

  const value = useMemo<BranchContextValue>(
    () => ({
      branches,
      activeBranch: branches.find((b) => b.id === activeId) ?? null,
      switchBranch,
      refetchBranches: load,
    }),
    [branches, activeId, switchBranch, load],
  );

  if (!ready) return <Loading />;

  return (
    <BranchContext.Provider value={value}>
      <Fragment key={activeId ?? "no-branch"}>{children}</Fragment>
    </BranchContext.Provider>
  );
}

export function useBranch() {
  const ctx = useContext(BranchContext);
  if (!ctx) throw new Error("useBranch must be used within BranchProvider");
  return ctx;
}
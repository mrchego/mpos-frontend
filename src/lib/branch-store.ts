// lib/branch-store.ts
//
// Which branch the signed-in person is working in. The id is only a REQUEST: it travels to
// the server as the X-Branch-Id header, and the server accepts it only if this user is
// allowed into that branch (see get_active_branch on the backend). Storing it here just
// remembers the last choice across reloads.

const KEY = "lrb.activeBranchId";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

let current: string | null = null;

export function getActiveBranchId(): string | null {
  if (current) return current;
  if (typeof window === "undefined") return null;
  try {
    const stored = window.localStorage.getItem(KEY);
    if (stored && UUID.test(stored)) current = stored;
  } catch {
    /* storage blocked: fall back to the server's default (primary) branch */
  }
  return current;
}

export function setActiveBranchId(id: string | null): void {
  current = id && UUID.test(id) ? id : null;
  if (typeof window === "undefined") return;
  try {
    if (current) window.localStorage.setItem(KEY, current);
    else window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/** Headers every tenant request adds. Empty until a branch is chosen. */
export function branchHeaders(): Record<string, string> {
  const id = getActiveBranchId();
  return id ? { "X-Branch-Id": id } : {};
}

// lib/pos/remember.ts
//
// The platform site remembers which business this device last opened, so the next visit is one
// tap. It is a convenience only: it holds a public name and slug, never a secret. (The secret
// that proves the device is paired is an HttpOnly cookie the page can't read.)

const KEY = "pos.lastCompany";
export type RememberedCompany = { name: string; slug: string; appUrl: string };

export function rememberCompany(c: RememberedCompany) {
  try {
    localStorage.setItem(KEY, JSON.stringify(c));
  } catch {
    /* private mode / storage full: the lookup just happens again */
  }
}

export function recallCompany(): RememberedCompany | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw);
    return typeof v?.name === "string" && typeof v?.slug === "string" && typeof v?.appUrl === "string" ? v : null;
  } catch {
    return null;
  }
}

export function forgetCompany() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

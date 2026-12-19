// lib/pos/pin.ts

const isTrivial = (pin: string) => {
  if (new Set(pin).size === 1) return true;
  const steps = new Set<number>();
  for (let i = 1; i < pin.length; i++) steps.add(Number(pin[i]) - Number(pin[i - 1]));
  return steps.size === 1 && (steps.has(1) || steps.has(-1));
};

/** A random PIN a manager can read out, that the server's rules (no repeats, no runs) accept. */
export function generatePin(length = 5): string {
  for (;;) {
    const bytes = crypto.getRandomValues(new Uint32Array(length));
    const pin = Array.from(bytes, (b) => String(b % 10)).join("");
    if (!isTrivial(pin)) return pin;
  }
}

/** A sign-in name suggestion from a first name: letters and numbers only, lower-case. */
export function suggestHandle(firstName: string): string {
  const h = firstName.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
  return /^[a-z]/.test(h) ? h.slice(0, 40) : "";
}

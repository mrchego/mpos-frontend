// components/pos/use-retry-countdown.ts
"use client";

import { useEffect, useState } from "react";

/** The "Try again in 12s" countdown the login form already uses, as a hook. */
export function useRetryCountdown() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (seconds <= 0) return;
    const t = setTimeout(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [seconds]);
  return [seconds, setSeconds] as const;
}

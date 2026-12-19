// components/pos/pin-pad.tsx
"use client";

import { Delete } from "lucide-react";
import { useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";
import { PIN_MAX_LENGTH, PIN_MIN_LENGTH } from "@/lib/pos/config";
import { cn } from "@/lib/utils";

/**
 * Touch-first PIN entry. Big keys for wet or hurried hands, and a physical keyboard works too
 * (digits, Backspace, Enter). The PIN is held by the parent as a string of digits.
 */
export function PinPad({
  value,
  onChange,
  onSubmit,
  submitLabel = "Continue",
  busy = false,
  disabled = false,
  error,
  autoFocus = true,
  minLength = PIN_MIN_LENGTH,
  maxLength = PIN_MAX_LENGTH,
}: {
  value: string;
  onChange: (next: string) => void;
  onSubmit: () => void;
  submitLabel?: string;
  busy?: boolean;
  disabled?: boolean;
  error?: string;
  autoFocus?: boolean;
  minLength?: number;
  maxLength?: number;
}) {
  const root = useRef<HTMLDivElement>(null);
  const locked = busy || disabled;
  const canSubmit = !locked && value.length >= minLength;

  useEffect(() => {
    if (autoFocus) root.current?.focus();
  }, [autoFocus]);

  const press = (d: string) => {
    if (locked || value.length >= maxLength) return;
    onChange(value + d);
  };
  const back = () => {
    if (!locked) onChange(value.slice(0, -1));
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (/^\d$/.test(e.key)) {
      e.preventDefault();
      press(e.key);
    } else if (e.key === "Backspace") {
      e.preventDefault();
      back();
    } else if (e.key === "Enter" && canSubmit) {
      e.preventDefault();
      onSubmit();
    }
  };

  const key = "h-16 rounded-2xl text-2xl font-semibold tabular-nums select-none";

  return (
    <div
      ref={root}
      tabIndex={0}
      role="group"
      aria-label="PIN pad"
      onKeyDown={onKeyDown}
      className="mx-auto w-full max-w-xs outline-none"
    >
      <div className="mb-2 flex justify-center gap-3 py-4" aria-hidden>
        {Array.from({ length: maxLength }).map((_, i) => (
          <span
            key={i}
            className={cn(
              "size-4 rounded-full border-2 transition-colors",
              i < value.length ? "border-primary bg-primary" : "border-muted-foreground/40",
              error && "border-destructive",
            )}
          />
        ))}
      </div>
      <output className="sr-only" aria-live="polite">{`${value.length} digits entered`}</output>
      <p role="alert" className="mb-3 min-h-10 text-center text-sm text-destructive">
        {error}
      </p>

      <div className="grid grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
          <Button key={d} type="button" variant="outline" className={key} onClick={() => press(d)} disabled={locked}>
            {d}
          </Button>
        ))}
        <span />
        <Button type="button" variant="outline" className={key} onClick={() => press("0")} disabled={locked}>
          0
        </Button>
        <Button type="button" variant="ghost" className={key} onClick={back} disabled={locked || !value} aria-label="Delete last digit">
          <Delete className="size-6" />
        </Button>
      </div>

      <Button type="button" className="mt-4 h-14 w-full rounded-2xl text-lg" onClick={onSubmit} disabled={!canSubmit}>
        {busy ? "Checking…" : submitLabel}
      </Button>
    </div>
  );
}

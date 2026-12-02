"use client";

import { cn } from "@/lib/utils";

const SIZES = {
  sm: "text-sm",
  md: "text-xl",
  lg: "text-2xl",
  xl: "text-4xl",
} as const;

export function StarRating({
  value,
  onChange,
  size = "md",
  readOnly = false,
}: {
  value: number;
  onChange?: (value: number) => void;
  size?: keyof typeof SIZES;
  readOnly?: boolean;
}) {
  const interactive = !readOnly && typeof onChange === "function";

  return (
    <div className="inline-flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = n <= value;
        const star = (
          <span
            className={cn(
              SIZES[size],
              "leading-none",
              filled ? "text-brand-light" : "text-faint",
            )}
          >
            {filled ? "★" : "☆"}
          </span>
        );
        if (!interactive) return <span key={n}>{star}</span>;
        return (
          <button
            key={n}
            type="button"
            onClick={() => onChange?.(n)}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            className="leading-none transition-transform hover:scale-125"
          >
            {star}
          </button>
        );
      })}
    </div>
  );
}

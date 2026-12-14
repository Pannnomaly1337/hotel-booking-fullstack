"use client";

import { useState } from "react";
import { formatTHB } from "@/lib/utils";
import type { PricingQuote } from "@/lib/hooks/use-pricing";

const COLLAPSED_COUNT = 6;

function nightLabel(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

export function PricePreview({ quote }: { quote: PricingQuote }) {
  const [expanded, setExpanded] = useState(false);
  const isDynamic = quote.roomSubtotal !== quote.flatSubtotal;
  const ruleName = (id: string) =>
    quote.appliedRules.find((r) => r.id === id)?.name ?? "";

  const many = quote.perNight.length > COLLAPSED_COUNT;
  const shown = expanded || !many ? quote.perNight : quote.perNight.slice(0, COLLAPSED_COUNT);
  const hidden = quote.perNight.length - shown.length;

  return (
    <div className="space-y-2 rounded-xl border border-white/10 bg-surface/60 p-3 text-sm">
      <div className="flex items-center justify-between font-medium text-fg">
        <span>Price preview</span>
        <span className="text-muted">
          {quote.nights} night{quote.nights > 1 ? "s" : ""}
        </span>
      </div>

      <ul className="space-y-1">
        {shown.map((n) => {
          const adjusted = n.finalRate !== n.baseRate;
          const rules = n.appliedRuleIds.map(ruleName).filter(Boolean).join(", ");
          return (
            <li key={n.date} className="flex items-baseline justify-between gap-2">
              <span className="text-muted">
                {nightLabel(n.date)}
                {rules && <span className="ml-1 text-xs text-brand-light">· {rules}</span>}
              </span>
              <span className={adjusted ? "text-brand-light" : "text-muted"}>
                {formatTHB(n.finalRate)}
              </span>
            </li>
          );
        })}
      </ul>

      {many && (
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className="text-xs font-medium text-brand-light hover:underline"
        >
          {expanded ? "Show less" : `Show all ${quote.nights} nights (+${hidden})`}
        </button>
      )}

      <div className="flex items-center justify-between border-t border-white/10 pt-2 font-semibold text-fg">
        <span>Room charge</span>
        <span>
          {isDynamic && (
            <span className="mr-2 text-xs font-normal text-faint line-through">
              {formatTHB(quote.flatSubtotal)}
            </span>
          )}
          {formatTHB(quote.roomSubtotal)}
        </span>
      </div>

      <p className="text-xs text-faint">+ taxes &amp; service confirmed at checkout</p>
    </div>
  );
}
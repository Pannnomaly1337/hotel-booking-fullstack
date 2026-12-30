"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { StarRating } from "@/components/star-rating";
import { useRoomReviews, type RoomReviews } from "@/lib/hooks/use-reviews";

type ReviewSort = "newest" | "highest" | "lowest";

function StarChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1 text-sm transition-colors",
        active
          ? "border-brand bg-brand/15 text-brand-light"
          : "border-border-2 text-dim hover:text-fg",
      )}
    >
      {children}
    </button>
  );
}

export function ReviewsSection({
  roomTypeId,
  initialData,
}: {
  roomTypeId: string;
  initialData?: RoomReviews;
}) {
  const { data, isLoading } = useRoomReviews(roomTypeId, initialData);
  const [star, setStar] = useState<number | null>(null);
  const [sort, setSort] = useState<ReviewSort>("newest");

  const visible = useMemo(() => {
    const items = data?.items ?? [];
    const filtered = star ? items.filter((r) => r.rating === star) : items;
    return [...filtered].sort((a, b) => {
      if (sort === "highest") return b.rating - a.rating;
      if (sort === "lowest") return a.rating - b.rating;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [data?.items, star, sort]);

  if (isLoading) return null;

  const hasReviews = !!data && data.count > 0;

  return (
    <div className="mt-8">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 className="font-display text-lg font-semibold">Guest reviews</h2>
        {hasReviews && (
          <>
            <StarRating value={Math.round(data.average ?? 0)} readOnly size="sm" />
            <span className="text-sm text-dim">
              {(data.average ?? 0).toFixed(1)} · {data.count} review
              {data.count > 1 ? "s" : ""}
            </span>
          </>
        )}
      </div>

      {!hasReviews ? (
        <p className="text-sm text-dim">No reviews yet.</p>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <StarChip active={star === null} onClick={() => setStar(null)}>
              All
            </StarChip>
            {[5, 4, 3, 2, 1].map((s) => (
              <StarChip key={s} active={star === s} onClick={() => setStar(s)}>
                {s}★
              </StarChip>
            ))}
            <select
              aria-label="Sort reviews"
              className="ml-auto rounded-lg border border-border-2 bg-surface px-3 py-1.5 text-sm text-fg outline-none focus:border-brand"
              value={sort}
              onChange={(e) => setSort(e.target.value as ReviewSort)}
            >
              <option value="newest">Newest</option>
              <option value="highest">Highest rated</option>
              <option value="lowest">Lowest rated</option>
            </select>
          </div>

          {visible.length === 0 ? (
            <p className="text-sm text-dim">No {star}★ reviews yet.</p>
          ) : (
            <ul className="space-y-3">
              {visible.map((r) => (
                <li
                  key={r.id}
                  className="rounded-xl border border-border bg-surface p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <StarRating value={r.rating} readOnly size="sm" />
                      <span className="text-sm font-semibold text-fg">
                        {r.booker.firstName}
                      </span>
                    </div>
                    <span className="text-xs text-faint">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  {r.comment && (
                    <p className="mt-2 text-sm text-muted">{r.comment}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRoomSearch } from "@/lib/hooks/use-rooms";
import { RoomCard } from "@/components/room-card";

export function FeaturedRooms() {
  const { data, isLoading } = useRoomSearch({});
  const trackRef = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const updateArrows = () => {
    const el = trackRef.current;
    if (!el) return;
    setAtStart(el.scrollLeft <= 4);
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
  };

  useEffect(() => {
    updateArrows();
  }, [data]);

  const scrollByView = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-80 animate-pulse rounded-2xl border border-border bg-surface"
          />
        ))}
      </div>
    );
  }

  const rooms = data ?? [];
  if (rooms.length === 0) {
    return <p className="text-dim">No rooms available right now.</p>;
  }

  return (
    <div className="relative">
      <div
        ref={trackRef}
        onScroll={updateArrows}
        className="flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {rooms.map((room) => (
          <div
            key={room.id}
            className="w-[85%] shrink-0 snap-start sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)]"
          >
            <RoomCard room={room} />
          </div>
        ))}
      </div>

      {rooms.length > 3 && (
        <>
          <button
            type="button"
            aria-label="Previous rooms"
            onClick={() => scrollByView(-1)}
            disabled={atStart}
            className="absolute -left-4 top-20 hidden h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-fg shadow-lg transition-opacity hover:border-brand/60 disabled:pointer-events-none disabled:opacity-0 lg:flex"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Next rooms"
            onClick={() => scrollByView(1)}
            disabled={atEnd}
            className="absolute -right-4 top-20 hidden h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-fg shadow-lg transition-opacity hover:border-brand/60 disabled:pointer-events-none disabled:opacity-0 lg:flex"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

export function RoomGallery({
  images,
  alt,
}: {
  images: string[];
  alt: string;
}) {
  const [active, setActive] = useState(0);

  if (images.length === 0) {
    return (
      <div className="mb-6 h-80 rounded-2xl border border-border bg-[#241a3a]" />
    );
  }

  return (
    <div className="mb-6 space-y-3">
      <div className="relative h-80 overflow-hidden rounded-2xl border border-border bg-[#241a3a]">
        <Image
          src={images[active]}
          alt={alt}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 66vw"
          className="object-cover"
        />
      </div>
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`View image ${i + 1}`}
              className={cn(
                "relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border transition-colors",
                i === active ? "border-brand" : "border-border hover:border-brand/60",
              )}
            >
              <Image src={src} alt="" fill sizes="96px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

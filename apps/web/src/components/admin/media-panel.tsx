"use client";

import { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { uploadToCloudinary } from "@/lib/cloudinary";
import {
  useRoomTypesForMedia,
  useImageSignature,
  useUpdateRoomTypeImages,
} from "@/lib/hooks/use-media";

const MAX_IMAGES = 10;

export function MediaPanel() {
  const { data: roomTypes, isLoading } = useRoomTypesForMedia();

  if (isLoading) return <p className="text-dim">Loading…</p>;
  if (!roomTypes?.length)
    return <p className="text-dim">No room types yet.</p>;

  return (
    <div className="space-y-4">
      {roomTypes.map((rt) => (
        <RoomTypeImages
          key={rt.id}
          id={rt.id}
          name={rt.name}
          initial={rt.images}
        />
      ))}
    </div>
  );
}

function RoomTypeImages({
  id,
  name,
  initial,
}: {
  id: string;
  name: string;
  initial: string[];
}) {
  const [images, setImages] = useState<string[]>(initial);
  const [baseline, setBaseline] = useState<string[]>(initial);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const signature = useImageSignature();
  const save = useUpdateRoomTypeImages();

  const dirty = JSON.stringify(images) !== JSON.stringify(baseline);
  const atMax = images.length >= MAX_IMAGES;

  const onUpload = async (file: File) => {
    setErr(null);
    setUploading(true);
    try {
      const sig = await signature.mutateAsync(id);
      const url = await uploadToCloudinary(file, sig);
      setImages((prev) => [...prev, url]);
    } catch {
      setErr("Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const remove = (url: string) =>
    setImages((prev) => prev.filter((u) => u !== url));
  const setCover = (url: string) =>
    setImages((prev) => [url, ...prev.filter((u) => u !== url)]);

  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h3 className="font-display text-lg font-semibold">{name}</h3>
          <span className="text-xs text-faint">
            {images.length}/{MAX_IMAGES}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <label
            className={cn(
              "rounded-lg border px-3 py-1.5 text-sm font-semibold",
              uploading || atMax
                ? "cursor-not-allowed border-border/50 text-faint"
                : "cursor-pointer border-border hover:border-brand/60",
            )}
          >
            {uploading ? "Uploading…" : atMax ? "Max 10 images" : "Upload image"}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={uploading || atMax}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void onUpload(f);
                e.target.value = "";
              }}
            />
          </label>
          <Button
            size="sm"
            disabled={!dirty || save.isPending}
            onClick={() =>
              save.mutate(
                { id, images },
                {
                  onSuccess: () => setBaseline(images),
                  onError: () => setErr("Save failed"),
                },
              )
            }
          >
            {save.isPending ? "Saving…" : "Save"}
          </Button>
        </div>
      </div>

      {err && <p className="mb-2 text-xs text-danger">{err}</p>}

      {images.length === 0 ? (
        <p className="text-sm text-faint">No images yet.</p>
      ) : (
        <div className="flex flex-wrap gap-3">
          {images.map((url, i) => (
            <div key={url}>
              <div className="relative h-24 w-36 overflow-hidden rounded-lg border border-border">
                <Image
                  src={url}
                  alt=""
                  fill
                  sizes="144px"
                  className="object-cover"
                />
                {i === 0 && (
                  <span className="absolute left-1 top-1 rounded bg-brand px-1.5 py-0.5 text-[10px] font-semibold text-ink">
                    Cover
                  </span>
                )}
              </div>
              <div className="mt-2 flex gap-2">
                {i !== 0 && (
                  <button
                    type="button"
                    onClick={() => setCover(url)}
                    className="rounded-md border border-border px-2 py-1 text-xs font-medium text-dim hover:border-brand/60 hover:text-fg"
                  >
                    Set cover
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => remove(url)}
                  className="rounded-md border border-danger/40 px-2 py-1 text-xs font-medium text-danger hover:border-danger"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

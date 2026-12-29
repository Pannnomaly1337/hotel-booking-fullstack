"use client";

import { useState } from "react";
import type { RoomType } from "@repo/types";
import {
  useAdminRoomTypes,
  useCreateRoomType,
  useUpdateRoomType,
  useDeleteRoomType,
  useArchiveRoomType,
  type RoomTypeInput,
} from "@/lib/hooks/use-admin-rooms";
import { apiErrorMessage, formatTHB } from "@/lib/utils";
import { Card, CardBody } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface FormState {
  name: string;
  slug: string;
  description: string;
  basePrice: string;
  baseCost: string;
  maxAdults: string;
  maxChildren: string;
  bedType: string;
  sizeSqm: string;
  images: string;
  amenities: string;
}

const EMPTY: FormState = {
  name: "",
  slug: "",
  description: "",
  basePrice: "",
  baseCost: "",
  maxAdults: "2",
  maxChildren: "0",
  bedType: "",
  sizeSqm: "",
  images: "",
  amenities: "",
};

const SLUG_RE = /^[a-z0-9-]+$/;

const textareaClass =
  "w-full rounded-lg border border-border-2 bg-surface px-4 py-3 text-sm text-fg placeholder:text-faint outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/30 disabled:opacity-50";

function fromType(t: RoomType): FormState {
  return {
    name: t.name,
    slug: t.slug,
    description: t.description,
    basePrice: String(Number(t.basePrice)),
    baseCost: "",
    maxAdults: String(t.maxAdults),
    maxChildren: String(t.maxChildren),
    bedType: t.bedType,
    sizeSqm: String(t.sizeSqm),
    images: (t.images ?? []).join(", "),
    amenities: (t.amenities ?? []).join(", "),
  };
}

function csv(s: string): string[] {
  return s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

export function RoomTypesPanel() {
  const list = useAdminRoomTypes();
  const createType = useCreateRoomType();
  const updateType = useUpdateRoomType();
  const deleteType = useDeleteRoomType();
  const archiveType = useArchiveRoomType();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<RoomType | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [err, setErr] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [archiveId, setArchiveId] = useState<string | null>(null);
  const [rowErr, setRowErr] = useState<{ id: string; msg: string } | null>(null);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const startCreate = () => {
    setEditing(null);
    setForm(EMPTY);
    setErr(null);
    setOpen(true);
  };

  const startEdit = (t: RoomType) => {
    setEditing(t);
    setForm(fromType(t));
    setErr(null);
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    setEditing(null);
    setErr(null);
  };

  const submit = () => {
    setErr(null);
    if (!form.name.trim()) return setErr("Name is required");
    if (!SLUG_RE.test(form.slug))
      return setErr("Slug must be lowercase letters, numbers, and dashes");
    if (!form.description.trim()) return setErr("Description is required");
    const basePrice = Number(form.basePrice);
    if (!Number.isFinite(basePrice) || basePrice <= 0)
      return setErr("Base price must be greater than 0");
    const maxAdults = Number(form.maxAdults);
    if (!Number.isInteger(maxAdults) || maxAdults < 1)
      return setErr("Max adults must be at least 1");
    const sizeSqm = Number(form.sizeSqm);
    if (!Number.isInteger(sizeSqm) || sizeSqm < 1)
      return setErr("Size (sqm) must be at least 1");
    if (!form.bedType.trim()) return setErr("Bed type is required");

    const input: RoomTypeInput = {
      name: form.name.trim(),
      slug: form.slug.trim(),
      description: form.description.trim(),
      basePrice,
      baseCost: form.baseCost.trim() ? Number(form.baseCost) : undefined,
      maxAdults,
      maxChildren: form.maxChildren.trim()
        ? Number(form.maxChildren)
        : undefined,
      bedType: form.bedType.trim(),
      sizeSqm,
      images: csv(form.images),
      amenities: csv(form.amenities),
    };

    const onError = (e: unknown) =>
      setErr(apiErrorMessage(e, "Could not save room type"));

    if (editing) {
      updateType.mutate(
        { id: editing.id, input },
        { onSuccess: close, onError },
      );
    } else {
      createType.mutate(input, { onSuccess: close, onError });
    }
  };

  const remove = (id: string) => {
    setRowErr(null);
    deleteType.mutate(id, {
      onSuccess: () => setConfirmId(null),
      onError: (e) => {
        setConfirmId(null);
        setRowErr({ id, msg: apiErrorMessage(e, "Could not delete room type") });
      },
    });
  };

  const toggleArchive = (t: RoomType) => {
    setRowErr(null);
    archiveType.mutate(
      { id: t.id, archived: !t.archivedAt },
      {
        onSuccess: () => setArchiveId(null),
        onError: (e) => {
          setArchiveId(null);
          setRowErr({ id: t.id, msg: apiErrorMessage(e, "Could not update") });
        },
      },
    );
  };

  const saving = createType.isPending || updateType.isPending;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold text-fg">
          Room types
        </h2>
        {!open && (
          <Button size="sm" onClick={startCreate}>
            New room type
          </Button>
        )}
      </div>

      {open && (
        <Card>
          <CardBody className="space-y-4">
            <p className="font-semibold text-fg">
              {editing ? `Edit: ${editing.name}` : "New room type"}
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name">
                <Input
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  placeholder="Deluxe Suite"
                />
              </Field>
              <Field label="Slug">
                <Input
                  value={form.slug}
                  onChange={(e) => set("slug", e.target.value)}
                  placeholder="deluxe-suite"
                />
              </Field>
              <Field label="Base price (THB)">
                <Input
                  type="number"
                  min={1}
                  value={form.basePrice}
                  onChange={(e) => set("basePrice", e.target.value)}
                />
              </Field>
              <Field
                label={
                  editing
                    ? "Base cost / floor (blank = keep current)"
                    : "Base cost / floor (optional)"
                }
              >
                <Input
                  type="number"
                  min={0}
                  value={form.baseCost}
                  onChange={(e) => set("baseCost", e.target.value)}
                />
              </Field>
              <Field label="Max adults">
                <Input
                  type="number"
                  min={1}
                  value={form.maxAdults}
                  onChange={(e) => set("maxAdults", e.target.value)}
                />
              </Field>
              <Field label="Max children">
                <Input
                  type="number"
                  min={0}
                  value={form.maxChildren}
                  onChange={(e) => set("maxChildren", e.target.value)}
                />
              </Field>
              <Field label="Bed type">
                <Input
                  value={form.bedType}
                  onChange={(e) => set("bedType", e.target.value)}
                  placeholder="King"
                />
              </Field>
              <Field label="Size (sqm)">
                <Input
                  type="number"
                  min={1}
                  value={form.sizeSqm}
                  onChange={(e) => set("sizeSqm", e.target.value)}
                />
              </Field>
            </div>

            <Field label="Description">
              <textarea
                className={textareaClass}
                rows={3}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </Field>

            <Field label="Image URLs (comma-separated)">
              <Input
                value={form.images}
                onChange={(e) => set("images", e.target.value)}
                placeholder="https://… , https://…"
              />
            </Field>

            <Field label="Amenities (comma-separated)">
              <Input
                value={form.amenities}
                onChange={(e) => set("amenities", e.target.value)}
                placeholder="Wi-Fi, Breakfast, Balcony"
              />
            </Field>

            {err && <p className="text-sm text-danger">{err}</p>}

            <div className="flex gap-3">
              <Button onClick={submit} disabled={saving}>
                {saving ? "Saving…" : editing ? "Save changes" : "Create room type"}
              </Button>
              <Button variant="secondary" onClick={close} disabled={saving}>
                Cancel
              </Button>
            </div>
          </CardBody>
        </Card>
      )}

      {list.isLoading && <p className="text-dim">Loading…</p>}
      {!list.isLoading && list.data?.length === 0 && (
        <p className="text-dim">No room types yet.</p>
      )}

      <div className="space-y-3">
        {list.data?.map((t) => (
          <Card key={t.id}>
            <CardBody className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-fg">{t.name}</span>
                  <Badge tone="muted">{t.slug}</Badge>
                  {t.archivedAt && <Badge tone="danger">Archived</Badge>}
                </div>
                <p className="mt-1 text-sm text-dim">
                  {formatTHB(t.basePrice)} · {t.bedType} · up to {t.maxAdults}{" "}
                  adults · {t.sizeSqm} ㎡
                </p>
                {rowErr?.id === t.id && (
                  <p className="mt-2 text-sm text-danger">{rowErr.msg}</p>
                )}
              </div>
              <div className="flex shrink-0 gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => startEdit(t)}
                >
                  Edit
                </Button>
                {archiveId === t.id ? (
                  <>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => toggleArchive(t)}
                      disabled={archiveType.isPending}
                    >
                      Confirm archive
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setArchiveId(null)}
                    >
                      Cancel
                    </Button>
                  </>
                ) : confirmId === t.id ? (
                  <>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => remove(t.id)}
                      disabled={deleteType.isPending}
                    >
                      Confirm delete
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setConfirmId(null)}
                    >
                      Cancel
                    </Button>
                  </>
                ) : (
                  <>
                    {t.archivedAt ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => toggleArchive(t)}
                        disabled={archiveType.isPending}
                      >
                        Restore
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setRowErr(null);
                          setConfirmId(null);
                          setArchiveId(t.id);
                        }}
                      >
                        Archive
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => {
                        setRowErr(null);
                        setArchiveId(null);
                        setConfirmId(t.id);
                      }}
                    >
                      Delete
                    </Button>
                  </>
                )}
              </div>
            </CardBody>
          </Card>
        ))}
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
"use client";

import { useState } from "react";
import type { RoomStatus } from "@repo/types";
import { useRooms } from "@/lib/hooks/use-staff";
import {
  useRoomTypes,
  useCreateRoom,
  useUpdateRoom,
  useDeleteRoom,
} from "@/lib/hooks/use-admin-rooms";
import { apiErrorMessage } from "@/lib/utils";
import { Card, CardBody } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const selectClass =
  "rounded-lg border border-border-2 bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-brand disabled:opacity-50";

const STATUS_TONE: Record<RoomStatus, "success" | "brand" | "muted" | "danger"> =
  {
    available: "success",
    occupied: "brand",
    reserved: "muted",
    cleaning: "muted",
    maintenance: "danger",
  };

export function RoomsPanel() {
  const types = useRoomTypes();
  const [typeFilter, setTypeFilter] = useState("");
  const list = useRooms(typeFilter ? { roomTypeId: typeFilter } : {});
  const createRoom = useCreateRoom();
  const updateRoom = useUpdateRoom();
  const deleteRoom = useDeleteRoom();

  const [open, setOpen] = useState(false);
  const [roomNumber, setRoomNumber] = useState("");
  const [floor, setFloor] = useState("");
  const [roomTypeId, setRoomTypeId] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [rowErr, setRowErr] = useState<{ id: string; msg: string } | null>(null);

  const [editId, setEditId] = useState<string | null>(null);
  const [editNumber, setEditNumber] = useState("");
  const [editFloor, setEditFloor] = useState("");
  const [editErr, setEditErr] = useState<string | null>(null);

  const close = () => {
    setOpen(false);
    setRoomNumber("");
    setFloor("");
    setRoomTypeId("");
    setErr(null);
  };

  const submit = () => {
    setErr(null);
    const n = Number(roomNumber);
    const f = Number(floor);
    if (!Number.isInteger(n) || n < 1)
      return setErr("Room number must be a positive integer");
    if (!Number.isInteger(f) || f < 0) return setErr("Floor must be 0 or more");
    if (!roomTypeId) return setErr("Select a room type");

    createRoom.mutate(
      { roomNumber: n, floor: f, roomTypeId },
      {
        onSuccess: close,
        onError: (e) => setErr(apiErrorMessage(e, "Could not create room")),
      },
    );
  };

  const startEdit = (id: string, number: number, roomFloor: number) => {
    setRowErr(null);
    setConfirmId(null);
    setEditId(id);
    setEditNumber(String(number));
    setEditFloor(String(roomFloor));
    setEditErr(null);
  };

  const cancelEdit = () => {
    setEditId(null);
    setEditErr(null);
  };

  const saveEdit = (id: string) => {
    setEditErr(null);
    const n = Number(editNumber);
    const f = Number(editFloor);
    if (!Number.isInteger(n) || n < 1)
      return setEditErr("Room number must be a positive integer");
    if (!Number.isInteger(f) || f < 0)
      return setEditErr("Floor must be 0 or more");

    updateRoom.mutate(
      { id, input: { roomNumber: n, floor: f } },
      {
        onSuccess: () => setEditId(null),
        onError: (e) => setEditErr(apiErrorMessage(e, "Could not update room")),
      },
    );
  };

  const remove = (id: string) => {
    setRowErr(null);
    deleteRoom.mutate(id, {
      onSuccess: () => setConfirmId(null),
      onError: (e) => {
        setConfirmId(null);
        setRowErr({ id, msg: apiErrorMessage(e, "Could not delete room") });
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold text-fg">Rooms</h2>
        <div className="flex items-center gap-3">
          <select
            className={selectClass}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="">All types</option>
            {types.data?.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          {!open && (
            <Button size="sm" onClick={() => setOpen(true)}>
              New room
            </Button>
          )}
        </div>
      </div>

      {open && (
        <Card>
          <CardBody className="space-y-4">
            <p className="font-semibold text-fg">New room</p>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Room number">
                <Input
                  type="number"
                  min={1}
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                />
              </Field>
              <Field label="Floor">
                <Input
                  type="number"
                  min={0}
                  value={floor}
                  onChange={(e) => setFloor(e.target.value)}
                />
              </Field>
              <Field label="Room type">
                <select
                  className={`${selectClass} w-full`}
                  value={roomTypeId}
                  onChange={(e) => setRoomTypeId(e.target.value)}
                >
                  <option value="">Select…</option>
                  {types.data?.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            {err && <p className="text-sm text-danger">{err}</p>}
            <div className="flex gap-3">
              <Button onClick={submit} disabled={createRoom.isPending}>
                {createRoom.isPending ? "Saving…" : "Create room"}
              </Button>
              <Button
                variant="secondary"
                onClick={close}
                disabled={createRoom.isPending}
              >
                Cancel
              </Button>
            </div>
          </CardBody>
        </Card>
      )}

      {list.isLoading && <p className="text-dim">Loading…</p>}
      {!list.isLoading && list.data?.length === 0 && (
        <p className="text-dim">No rooms yet.</p>
      )}

      <div className="space-y-3">
        {list.data?.map((r) => (
          <Card key={r.id}>
            {editId === r.id ? (
              <CardBody className="space-y-4">
                <p className="font-semibold text-fg">
                  Edit Room {r.roomNumber}{" "}
                  <span className="font-normal text-dim">
                    · {r.roomType?.name ?? "—"}
                  </span>
                </p>
                <div className="grid max-w-md gap-4 sm:grid-cols-2">
                  <Field label="Room number">
                    <Input
                      type="number"
                      min={1}
                      value={editNumber}
                      onChange={(e) => setEditNumber(e.target.value)}
                    />
                  </Field>
                  <Field label="Floor">
                    <Input
                      type="number"
                      min={0}
                      value={editFloor}
                      onChange={(e) => setEditFloor(e.target.value)}
                    />
                  </Field>
                </div>
                {editErr && <p className="text-sm text-danger">{editErr}</p>}
                <div className="flex gap-3">
                  <Button
                    size="sm"
                    onClick={() => saveEdit(r.id)}
                    disabled={updateRoom.isPending}
                  >
                    {updateRoom.isPending ? "Saving…" : "Save changes"}
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={cancelEdit}
                    disabled={updateRoom.isPending}
                  >
                    Cancel
                  </Button>
                </div>
              </CardBody>
            ) : (
              <CardBody className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-fg">
                      Room {r.roomNumber}
                    </span>
                    <Badge tone={STATUS_TONE[r.status]}>{r.status}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-dim">
                    Floor {r.floor} · {r.roomType?.name ?? "—"}
                  </p>
                  {rowErr?.id === r.id && (
                    <p className="mt-2 text-sm text-danger">{rowErr.msg}</p>
                  )}
                </div>
                <div className="flex shrink-0 gap-2">
                  {confirmId === r.id ? (
                    <>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => remove(r.id)}
                        disabled={deleteRoom.isPending}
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
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => startEdit(r.id, r.roomNumber, r.floor)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => {
                          setRowErr(null);
                          setConfirmId(r.id);
                        }}
                      >
                        Delete
                      </Button>
                    </>
                  )}
                </div>
              </CardBody>
            )}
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

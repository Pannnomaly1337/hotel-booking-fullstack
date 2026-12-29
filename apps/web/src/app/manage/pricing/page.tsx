"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ApiResponse } from "@repo/types";
import { api } from "@/lib/api";
import { cn, apiErrorMessage } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  usePricingRules,
  useCreateRule,
  useUpdateRule,
  useDeleteRule,
  type PricingRule,
  type PricingRuleType,
  type RuleInput,
} from "@/lib/hooks/use-pricing-rules";

const TYPES: { value: PricingRuleType; label: string }[] = [
  { value: "date_range", label: "Date range (season / holiday)" },
  { value: "day_of_week", label: "Day of week" },
  { value: "length_of_stay", label: "Length of stay" },
  { value: "occupancy", label: "Occupancy" },
  { value: "lead_time", label: "Lead time" },
];

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface FormState {
  name: string;
  type: PricingRuleType;
  adjustmentPct: string;
  priority: string;
  active: boolean;
  roomTypeId: string;
  startDate: string;
  endDate: string;
  daysOfWeek: number[];
  minNights: string;
  minOccupancy: string;
  minLeadDays: string;
  maxLeadDays: string;
}

const EMPTY: FormState = {
  name: "",
  type: "date_range",
  adjustmentPct: "",
  priority: "0",
  active: true,
  roomTypeId: "",
  startDate: "",
  endDate: "",
  daysOfWeek: [],
  minNights: "",
  minOccupancy: "",
  minLeadDays: "",
  maxLeadDays: "",
};

function fromRule(r: PricingRule): FormState {
  return {
    name: r.name,
    type: r.type,
    adjustmentPct: String(Number(r.adjustmentPct)),
    priority: String(r.priority),
    active: r.active,
    roomTypeId: r.roomTypeId ?? "",
    startDate: r.startDate ? r.startDate.slice(0, 10) : "",
    endDate: r.endDate ? r.endDate.slice(0, 10) : "",
    daysOfWeek: r.daysOfWeek ?? [],
    minNights: r.minNights != null ? String(r.minNights) : "",
    minOccupancy: r.minOccupancy != null ? String(Number(r.minOccupancy)) : "",
    minLeadDays: r.minLeadDays != null ? String(r.minLeadDays) : "",
    maxLeadDays: r.maxLeadDays != null ? String(r.maxLeadDays) : "",
  };
}

function useRoomTypeOptions() {
  return useQuery({
    queryKey: ["room-type-options"],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<{ id: string; name: string }[]>>("/room-types");
      return data.data;
    },
  });
}

export default function PricingRulesPage() {
  const rules = usePricingRules();
  const roomTypes = useRoomTypeOptions();
  const createRule = useCreateRule();
  const updateRule = useUpdateRule();
  const deleteRule = useDeleteRule();

  const [editing, setEditing] = useState<PricingRule | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [err, setErr] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const startCreate = () => {
    setEditing(null);
    setForm(EMPTY);
    setErr(null);
    setOpen(true);
  };

  const startEdit = (r: PricingRule) => {
    setEditing(r);
    setForm(fromRule(r));
    setErr(null);
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    setEditing(null);
  };

  const buildPayload = (): RuleInput => {
    const p: RuleInput = {
      name: form.name,
      adjustmentPct: Number(form.adjustmentPct),
      priority: form.priority ? Number(form.priority) : 0,
      active: form.active,
      roomTypeId: form.roomTypeId || undefined,
    };
    if (!editing) p.type = form.type;
    switch (form.type) {
      case "date_range":
        p.startDate = form.startDate;
        p.endDate = form.endDate;
        break;
      case "day_of_week":
        p.daysOfWeek = form.daysOfWeek;
        break;
      case "length_of_stay":
        p.minNights = Number(form.minNights);
        break;
      case "occupancy":
        p.minOccupancy = Number(form.minOccupancy);
        break;
      case "lead_time":
        if (form.minLeadDays) p.minLeadDays = Number(form.minLeadDays);
        if (form.maxLeadDays) p.maxLeadDays = Number(form.maxLeadDays);
        break;
    }
    return p;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    try {
      const payload = buildPayload();
      if (editing) await updateRule.mutateAsync({ id: editing.id, input: payload });
      else await createRule.mutateAsync(payload);
      close();
    } catch (e2) {
      setErr(apiErrorMessage(e2, "Could not save the rule"));
    }
  };

  const toggleActive = (r: PricingRule) =>
    updateRule.mutate({ id: r.id, input: { active: !r.active } });

  const remove = (r: PricingRule) => {
    deleteRule.mutate(r.id);
    setConfirmId(null);
  };

  const roomTypeName = (id: string | null) =>
    id ? (roomTypes.data?.find((t) => t.id === id)?.name ?? id) : "All room types";

  const saving = createRule.isPending || updateRule.isPending;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-bold">Pricing rules</h2>
        {!open && <Button onClick={startCreate}>New rule</Button>}
      </div>

      {open && (
        <Card>
          <CardBody>
            <form onSubmit={submit} className="space-y-5">
              <h3 className="font-semibold">{editing ? "Edit rule" : "New rule"}</h3>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <Label>Name</Label>
                  <Input
                    value={form.name}
                    onChange={(e) => set("name", e.target.value)}
                    placeholder="New Year high season"
                    required
                  />
                </div>
                <div>
                  <Label>Type</Label>
                  <select
                    value={form.type}
                    onChange={(e) => set("type", e.target.value as PricingRuleType)}
                    disabled={!!editing}
                    className="w-full rounded-lg border border-border-2 bg-surface px-4 py-3 text-sm text-fg disabled:opacity-50"
                  >
                    {TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                  {editing && (
                    <p className="mt-1 text-xs text-faint">
                      Type can&apos;t be changed — delete &amp; recreate instead
                    </p>
                  )}
                </div>
                <div>
                  <Label>Adjustment %</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.adjustmentPct}
                    onChange={(e) => set("adjustmentPct", e.target.value)}
                    placeholder="+30 surcharge, -10 discount"
                    required
                  />
                </div>
                <div>
                  <Label>Priority</Label>
                  <Input
                    type="number"
                    value={form.priority}
                    onChange={(e) => set("priority", e.target.value)}
                  />
                </div>
                <div className="md:col-span-2">
                  <Label>Scope</Label>
                  <select
                    value={form.roomTypeId}
                    onChange={(e) => set("roomTypeId", e.target.value)}
                    className="w-full rounded-lg border border-border-2 bg-surface px-4 py-3 text-sm text-fg"
                  >
                    <option value="">All room types (global)</option>
                    {roomTypes.data?.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {form.type === "date_range" && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <Label>Start date</Label>
                    <Input
                      type="date"
                      value={form.startDate}
                      onChange={(e) => set("startDate", e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label>End date</Label>
                    <Input
                      type="date"
                      value={form.endDate}
                      onChange={(e) => set("endDate", e.target.value)}
                      required
                    />
                  </div>
                </div>
              )}

              {form.type === "day_of_week" && (
                <div>
                  <Label>Days</Label>
                  <div className="flex flex-wrap gap-2">
                    {DOW.map((d, i) => {
                      const on = form.daysOfWeek.includes(i);
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() =>
                            set(
                              "daysOfWeek",
                              on
                                ? form.daysOfWeek.filter((x) => x !== i)
                                : [...form.daysOfWeek, i].sort(),
                            )
                          }
                          className={cn(
                            "rounded-lg border px-3 py-2 text-sm",
                            on
                              ? "border-brand bg-brand/15 text-brand-light"
                              : "border-border-2 text-muted hover:text-fg",
                          )}
                        >
                          {d}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {form.type === "length_of_stay" && (
                <div className="md:w-1/2">
                  <Label>Minimum nights</Label>
                  <Input
                    type="number"
                    min="1"
                    value={form.minNights}
                    onChange={(e) => set("minNights", e.target.value)}
                    required
                  />
                </div>
              )}

              {form.type === "occupancy" && (
                <div className="md:w-1/2">
                  <Label>Minimum occupancy (%)</Label>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    value={form.minOccupancy}
                    onChange={(e) => set("minOccupancy", e.target.value)}
                    required
                  />
                </div>
              )}

              {form.type === "lead_time" && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <Label>Min lead days (early-bird)</Label>
                    <Input
                      type="number"
                      min="0"
                      value={form.minLeadDays}
                      onChange={(e) => set("minLeadDays", e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>Max lead days (last-minute)</Label>
                    <Input
                      type="number"
                      min="0"
                      value={form.maxLeadDays}
                      onChange={(e) => set("maxLeadDays", e.target.value)}
                    />
                  </div>
                </div>
              )}

              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => set("active", e.target.checked)}
                />
                Active
              </label>

              {err && <p className="text-sm text-danger">{err}</p>}

              <div className="flex gap-3">
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving…" : editing ? "Save changes" : "Create rule"}
                </Button>
                <Button type="button" variant="secondary" onClick={close}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      )}

      {rules.isLoading ? (
        <p className="text-dim">Loading…</p>
      ) : rules.data && rules.data.length > 0 ? (
        <ul className="space-y-3">
          {rules.data.map((r) => {
            const pct = Number(r.adjustmentPct);
            return (
              <li
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{r.name}</span>
                    <Badge tone="brand">{r.type}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-dim">
                    <span className={pct >= 0 ? "text-success" : "text-brand-light"}>
                      {pct >= 0 ? "+" : ""}
                      {pct}%
                    </span>{" "}
                    · {roomTypeName(r.roomTypeId)} · priority {r.priority}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleActive(r)}
                    title={r.active ? "Click to disable" : "Click to enable"}
                    className={cn(
                      "rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
                      r.active
                        ? "bg-success/15 text-success hover:bg-success/25"
                        : "bg-border text-muted hover:text-fg",
                    )}
                  >
                    {r.active ? "Active" : "Inactive"}
                  </button>
                  {confirmId === r.id ? (
                    <>
                      <Button variant="danger" size="sm" onClick={() => remove(r)}>
                        Confirm delete
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setConfirmId(null)}
                      >
                        Cancel
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => startEdit(r)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setConfirmId(r.id)}
                      >
                        Delete
                      </Button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-dim">No pricing rules yet.</p>
      )}
    </div>
  );
}
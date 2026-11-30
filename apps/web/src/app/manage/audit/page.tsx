"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  useAuditLogs,
  useAuditTimeline,
  type AuditLog,
  type AuditFilters,
} from "@/lib/hooks/use-audit-logs";

const ENTITIES = ["", "booking", "room", "pricing_rule"];
const LIMIT = 15;

const ACTIONS_BY_ENTITY: Record<string, string[]> = {
  booking: ["created", "cancelled", "checked_in", "checked_out"],
  room: ["status_changed"],
  pricing_rule: ["created", "updated", "deleted"],
};

const ALL_ACTIONS = [
  "created",
  "updated",
  "deleted",
  "cancelled",
  "checked_in",
  "checked_out",
  "status_changed",
];

function actionsFor(entity: string) {
  return entity ? (ACTIONS_BY_ENTITY[entity] ?? []) : ALL_ACTIONS;
}

function when(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function Json({ label, value }: { label: string; value: unknown }) {
  if (value == null) return null;
  return (
    <div className="min-w-0 flex-1">
      <p className="mb-1 text-xs font-semibold text-faint">{label}</p>
      <pre className="overflow-x-auto rounded-lg border border-border bg-inset p-3 text-xs text-muted">
        {JSON.stringify(value, null, 2)}
      </pre>
    </div>
  );
}

function AuditRow({ log }: { log: AuditLog }) {
  const [open, setOpen] = useState(false);
  const [timelineOn, setTimelineOn] = useState(false);
  const timeline = useAuditTimeline(log.entity, log.entityId ?? "", timelineOn && !!log.entityId);

  return (
    <li className="rounded-2xl border border-border bg-surface">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full flex-wrap items-center justify-between gap-3 p-4 text-left"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand">{log.action}</Badge>
            <span className="text-sm text-muted">{log.entity}</span>
            {log.entityId && (
              <span className="truncate font-mono text-xs text-faint">{log.entityId}</span>
            )}
          </div>
          <p className="mt-1 text-xs text-dim">
            {log.actorEmail ?? "system"}
            {log.actorRole && <span className="text-brand-light"> · {log.actorRole}</span>} ·{" "}
            {when(log.createdAt)}
            {log.ipAddress && <span> · {log.ipAddress}</span>}
          </p>
        </div>
        <span className="text-xs text-faint">{open ? "▲" : "▼"}</span>
      </button>

      {open && (
        <div className="space-y-4 border-t border-border p-4">
          <div className="flex flex-col gap-4 md:flex-row">
            <Json label="Before" value={log.before} />
            <Json label="After" value={log.after} />
            {log.before == null && log.after == null && (
              <p className="text-xs text-faint">No snapshot</p>
            )}
          </div>

          {log.entityId && (
            <div>
              <Button variant="secondary" size="sm" onClick={() => setTimelineOn((t) => !t)}>
                {timelineOn ? "Hide timeline" : "View timeline"}
              </Button>
              {timelineOn && (
                <div className="mt-3">
                  {timeline.isLoading ? (
                    <p className="text-xs text-dim">Loading…</p>
                  ) : (
                    <ol className="max-h-80 space-y-1 overflow-y-auto pr-1">
                      {timeline.data?.map((t) => (
                        <li key={t.id} className="flex items-center gap-2 text-xs text-muted">
                          <span className="text-faint">{when(t.createdAt)}</span>
                          <Badge tone="muted">{t.action}</Badge>
                          <span className="text-dim">{t.actorEmail ?? "system"}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </li>
  );
}

export default function AuditLogPage() {
  const [entity, setEntity] = useState("");
  const [action, setAction] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [applied, setApplied] = useState<AuditFilters>({});
  const [page, setPage] = useState(1);

  const query = useAuditLogs({ ...applied, page, limit: LIMIT });
  const data = query.data;

  const changeEntity = (next: string) => {
    setEntity(next);
    if (action && !actionsFor(next).includes(action)) setAction("");
  };

  const apply = (e: React.FormEvent) => {
    e.preventDefault();
    setApplied({ entity, action, from, to });
    setPage(1);
  };

  const reset = () => {
    setEntity("");
    setAction("");
    setFrom("");
    setTo("");
    setApplied({});
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <h2 className="font-display text-xl font-bold">Audit log</h2>

      <form
        onSubmit={apply}
        className="grid grid-cols-1 items-end gap-3 rounded-2xl border border-border bg-surface p-4 md:grid-cols-5"
      >
        <div>
          <Label>Entity</Label>
          <select
            value={entity}
            onChange={(e) => changeEntity(e.target.value)}
            className="w-full rounded-lg border border-border-2 bg-surface px-4 py-3 text-sm text-fg"
          >
            {ENTITIES.map((en) => (
              <option key={en} value={en}>
                {en || "All"}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label>Action</Label>
          <select
            value={action}
            onChange={(e) => setAction(e.target.value)}
            className="w-full rounded-lg border border-border-2 bg-surface px-4 py-3 text-sm text-fg"
          >
            <option value="">All</option>
            {actionsFor(entity).map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label>From</Label>
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <Label>To</Label>
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <div className="flex gap-2">
          <Button type="submit" className="flex-1">
            Apply
          </Button>
          <Button type="button" variant="secondary" onClick={reset}>
            Reset
          </Button>
        </div>
      </form>

      {query.isLoading ? (
        <p className="text-dim">Loading…</p>
      ) : data && data.items.length > 0 ? (
        <>
          <ul className="space-y-3">
            {data.items.map((log) => (
              <AuditRow key={log.id} log={log} />
            ))}
          </ul>

          <div className="flex items-center justify-between">
            <p className="text-sm text-dim">
              Page {data.page} of {data.totalPages} · {data.total} entries
            </p>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= data.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </>
      ) : (
        <p className="text-dim">No audit entries match.</p>
      )}
    </div>
  );
}
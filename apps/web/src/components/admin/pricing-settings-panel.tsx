"use client";

import { useEffect, useState } from "react";
import {
  useSettings,
  useUpdateSetting,
  SETTING_KEYS,
} from "@/lib/hooks/use-settings";
import { apiErrorMessage, formatTHB } from "@/lib/utils";
import { Card, CardBody } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

const SAMPLE_BASE = 1200;

export function PricingSettingsPanel() {
  const settings = useSettings();
  const update = useUpdateSetting();

  const current = settings.data?.[SETTING_KEYS.MAX_INCREASE_PCT] ?? "";
  const [value, setValue] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (settings.data) setValue(current);
  }, [settings.data, current]);

  const num = Number(value);
  const invalid = value.trim() === "" || !Number.isFinite(num) || num < 0;
  const dirty = value.trim() !== current;
  const ceiling = Number.isFinite(num)
    ? SAMPLE_BASE * (1 + num / 100)
    : SAMPLE_BASE;

  const save = () => {
    setErr(null);
    setSaved(false);
    if (invalid) {
      setErr("Enter a number of 0 or more");
      return;
    }
    update.mutate(
      { key: SETTING_KEYS.MAX_INCREASE_PCT, value: String(num) },
      {
        onSuccess: () => setSaved(true),
        onError: (e) => setErr(apiErrorMessage(e, "Could not save setting")),
      },
    );
  };

  if (settings.isLoading) {
    return <div className="text-dim">Loading…</div>;
  }

  return (
    <div className="max-w-2xl space-y-6">
      <Card>
        <CardBody className="space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-fg">
              Dynamic pricing ceiling
            </h2>
            <p className="mt-1 text-sm text-dim">
              The maximum a room price can rise above its base price. Caps how
              far pricing rules can push a nightly rate.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="max-pct">Max increase (%)</Label>
            <div className="flex items-center gap-3">
              <Input
                id="max-pct"
                type="number"
                min={0}
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  setSaved(false);
                  setErr(null);
                }}
                className="w-32"
              />
              <span className="text-sm text-dim">
                Current: <span className="text-fg">{current || "—"}%</span>
              </span>
            </div>
            {err && <p className="text-sm text-danger">{err}</p>}
            {saved && !dirty && <p className="text-sm text-success">Saved</p>}
          </div>

          <div className="rounded-xl border border-border bg-inset p-4 text-sm">
            <p className="text-muted">Example</p>
            <p className="mt-1 text-fg">
              A {formatTHB(SAMPLE_BASE)} base room can rise to at most{" "}
              <span className="font-semibold text-brand-light">
                {formatTHB(ceiling)}
              </span>{" "}
              (+{Number.isFinite(num) ? num : 0}%)
            </p>
          </div>

          <div className="flex gap-2">
            <Button
              onClick={save}
              disabled={!dirty || invalid || update.isPending}
            >
              {update.isPending ? "Saving…" : "Save changes"}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setValue(current);
                setErr(null);
                setSaved(false);
              }}
              disabled={!dirty || update.isPending}
            >
              Cancel
            </Button>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="space-y-2 text-sm text-dim">
          <p className="font-semibold text-muted">Floor / Ceiling</p>
          <p>
            <span className="text-fg">Floor (baseCost)</span> — the lowest a
            nightly rate can go; discounts never drop a price below cost.
          </p>
          <p>
            <span className="text-fg">Ceiling</span> = base price × (1 + max% ÷
            100) — the highest a rate can go no matter how many rules stack.
          </p>
          <p>
            This value lives as a DB setting, not a code constant, so an admin
            can tune it without a redeploy.
          </p>
        </CardBody>
      </Card>
    </div>
  );
}

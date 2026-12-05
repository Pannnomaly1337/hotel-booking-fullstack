"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";
import { isAdmin } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { PricingSettingsPanel } from "@/components/admin/pricing-settings-panel";
import { RoomTypesPanel } from "@/components/admin/room-types-panel";

type Tab = "pricing" | "room-types" | "staff";

const TABS: { id: Tab; label: string }[] = [
  { id: "pricing", label: "Pricing" },
  { id: "room-types", label: "Room types" },
  { id: "staff", label: "Staff accounts" },
];

export default function AdminSettingsPage() {
  const { user, authLoading } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("pricing");

  useEffect(() => {
    if (authLoading) return;
    if (!isAdmin(user?.role)) router.replace("/manage/pricing");
  }, [authLoading, user, router]);

  if (!isAdmin(user?.role)) {
    return <div className="py-10 text-dim">Admin access only…</div>;
  }

  return (
    <div>
      <div className="mb-7 inline-flex rounded-xl border border-border bg-surface p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "rounded-lg px-4 py-2 text-sm font-semibold transition-colors",
              tab === t.id
                ? "bg-brand text-ink"
                : "text-dim hover:text-fg",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "pricing" && <PricingSettingsPanel />}
      {tab === "room-types" && <RoomTypesPanel />}
      {tab === "staff" && (
        <PlaceholderPanel title="Staff account management" milestone="M5.4.4d" />
      )}
    </div>
  );
}

function PlaceholderPanel({
  title,
  milestone,
}: {
  title: string;
  milestone: string;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-border-2 bg-surface/50 p-10 text-center">
      <p className="font-display text-lg font-semibold text-fg">{title}</p>
      <p className="mt-2 text-sm text-dim">Coming in {milestone}</p>
    </div>
  );
}

"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/auth-context";
import { isManager, isAdmin, homeForRole } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { SiteNav } from "@/components/site-nav";

const LEAD_TABS = [
  { href: "/manage/analytics", label: "Analytics" },
  { href: "/manage/media", label: "Media" },
  { href: "/manage/pricing", label: "Pricing rules" },
];

const ADMIN_TABS = [{ href: "/manage/settings", label: "Settings" }];

const TRAILING_TABS = [{ href: "/manage/audit", label: "Audit log" }];

export default function ManageLayout({ children }: { children: React.ReactNode }) {
  const { user, authLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (authLoading) return;
    if (!user) router.replace("/login");
    else if (!isManager(user.role)) router.replace(homeForRole(user.role));
  }, [authLoading, user, router]);

  if (authLoading || !isManager(user?.role)) {
    return <div className="p-16 text-dim">Loading…</div>;
  }

  const tabs = [
    ...LEAD_TABS,
    ...(isAdmin(user?.role) ? ADMIN_TABS : []),
    ...TRAILING_TABS,
  ];

  return (
    <>
      <SiteNav />
      <main className="px-6 py-10 md:px-18">
      <h1 className="font-display text-3xl font-bold">Management</h1>
      <p className="mt-1 text-sm text-dim">
        Signed in as <span className="text-brand-light">{user?.role}</span>
      </p>

      <nav className="mb-8 mt-7 flex gap-2 border-b border-border">
        {tabs.map((t) => {
          const active = pathname === t.href || pathname.startsWith(t.href + "/");
          return (
            <Link
              key={t.href}
              href={t.href}
              className={cn(
                "-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold",
                active
                  ? "border-brand text-fg"
                  : "border-transparent text-dim hover:text-fg",
              )}
            >
              {t.label}
            </Link>
          );
        })}
      </nav>

      {children}
      </main>
    </>
  );
}
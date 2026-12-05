"use client";

import { useState } from "react";
import type { PublicUser } from "@repo/types";
import { useAuth } from "@/contexts/auth-context";
import {
  useStaffAccounts,
  useCreateStaff,
  useUpdateStaff,
  ASSIGNABLE_ROLES,
  type StaffRole,
  type CreateStaffInput,
} from "@/lib/hooks/use-admin-staff";
import { apiErrorMessage } from "@/lib/utils";
import { Card, CardBody } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const selectClass =
  "rounded-lg border border-border-2 bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-brand disabled:opacity-50";

interface FormState {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  role: StaffRole;
}

const EMPTY: FormState = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  password: "",
  role: "frontdesk",
};

export function StaffPanel() {
  const { user } = useAuth();
  const list = useStaffAccounts();
  const createStaff = useCreateStaff();
  const updateStaff = useUpdateStaff();

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [err, setErr] = useState<string | null>(null);
  const [rowErr, setRowErr] = useState<{ id: string; msg: string } | null>(null);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const close = () => {
    setOpen(false);
    setForm(EMPTY);
    setErr(null);
  };

  const submit = () => {
    setErr(null);
    if (!form.firstName.trim() || !form.lastName.trim())
      return setErr("First and last name are required");
    if (!/^\S+@\S+\.\S+$/.test(form.email))
      return setErr("A valid email is required");
    if (form.password.length < 8)
      return setErr("Password must be at least 8 characters");

    const input: CreateStaffInput = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || undefined,
      password: form.password,
      role: form.role,
    };
    createStaff.mutate(input, {
      onSuccess: close,
      onError: (e) => setErr(apiErrorMessage(e, "Could not create staff")),
    });
  };

  const changeRole = (u: PublicUser, role: StaffRole) => {
    setRowErr(null);
    updateStaff.mutate(
      { id: u.id, input: { role } },
      {
        onError: (e) =>
          setRowErr({ id: u.id, msg: apiErrorMessage(e, "Could not change role") }),
      },
    );
  };

  const toggleActive = (u: PublicUser) => {
    setRowErr(null);
    updateStaff.mutate(
      { id: u.id, input: { isActive: !u.isActive } },
      {
        onError: (e) =>
          setRowErr({
            id: u.id,
            msg: apiErrorMessage(e, "Could not update status"),
          }),
      },
    );
  };

  const hasSelf = list.data?.some((u) => u.id === user?.id);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold text-fg">
          Staff accounts
        </h2>
        {!open && (
          <Button size="sm" onClick={() => setOpen(true)}>
            New staff
          </Button>
        )}
      </div>

      {open && (
        <Card>
          <CardBody className="space-y-4">
            <p className="font-semibold text-fg">New staff account</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="First name">
                <Input
                  value={form.firstName}
                  onChange={(e) => set("firstName", e.target.value)}
                />
              </Field>
              <Field label="Last name">
                <Input
                  value={form.lastName}
                  onChange={(e) => set("lastName", e.target.value)}
                />
              </Field>
              <Field label="Email">
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                />
              </Field>
              <Field label="Phone (optional)">
                <Input
                  value={form.phone}
                  onChange={(e) => set("phone", e.target.value)}
                />
              </Field>
              <Field label="Password (min 8)">
                <Input
                  type="password"
                  value={form.password}
                  onChange={(e) => set("password", e.target.value)}
                />
              </Field>
              <Field label="Role">
                <select
                  className={`${selectClass} w-full`}
                  value={form.role}
                  onChange={(e) => set("role", e.target.value as StaffRole)}
                >
                  {ASSIGNABLE_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            {err && <p className="text-sm text-danger">{err}</p>}
            <div className="flex gap-3">
              <Button onClick={submit} disabled={createStaff.isPending}>
                {createStaff.isPending ? "Creating…" : "Create"}
              </Button>
              <Button
                variant="secondary"
                onClick={close}
                disabled={createStaff.isPending}
              >
                Cancel
              </Button>
            </div>
          </CardBody>
        </Card>
      )}

      {list.isLoading && <p className="text-dim">Loading…</p>}
      {!list.isLoading && list.data?.length === 0 && (
        <p className="text-dim">No staff accounts yet.</p>
      )}

      <div className="space-y-3">
        {list.data?.map((u) => {
          const isSelf = u.id === user?.id;
          return (
            <Card key={u.id}>
              <CardBody className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-fg">
                      {u.firstName} {u.lastName}
                    </span>
                    {isSelf && <Badge tone="brand">You</Badge>}
                    <Badge tone={u.isActive ? "success" : "muted"}>
                      {u.isActive ? "Active" : "Disabled"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-dim">{u.email}</p>
                  {rowErr?.id === u.id && (
                    <p className="mt-2 text-sm text-danger">{rowErr.msg}</p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <select
                    className={selectClass}
                    value={u.role}
                    disabled={isSelf || updateStaff.isPending}
                    onChange={(e) =>
                      changeRole(u, e.target.value as StaffRole)
                    }
                  >
                    {ASSIGNABLE_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  <Button
                    size="sm"
                    variant={u.isActive ? "danger" : "secondary"}
                    disabled={isSelf || updateStaff.isPending}
                    onClick={() => toggleActive(u)}
                  >
                    {u.isActive ? "Deactivate" : "Activate"}
                  </Button>
                </div>
              </CardBody>
            </Card>
          );
        })}
      </div>

      {hasSelf && (
        <p className="text-xs text-faint">
          Your own account can&apos;t be deactivated or demoted here.
        </p>
      )}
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

"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api } from "@/lib/api";
import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const schema = z
  .object({
    password: z.string().min(8, "At least 8 characters"),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, {
    message: "Passwords do not match",
    path: ["confirm"],
  });
type FormValues = z.infer<typeof schema>;

function ResetInner() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (v: FormValues) => {
    setErr(null);
    try {
      await api.post("/users/auth/cookie/reset-password", {
        token,
        password: v.password,
      });
      setDone(true);
    } catch {
      setErr(
        "This reset link is invalid or has expired. Please request a new one.",
      );
    }
  };

  if (!token) {
    return (
      <AuthShell tab="login">
        <h2 className="mb-2 font-display text-2xl font-semibold">
          Reset password
        </h2>
        <p className="mb-7 text-sm text-dim">
          This link is missing its reset token. Please open the link from your
          email again.
        </p>
        <Link href="/forgot-password" className="font-semibold text-brand">
          Request a new link
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell tab="login">
      <h2 className="mb-2 font-display text-2xl font-semibold">
        Reset password
      </h2>

      {done ? (
        <>
          <p className="mb-7 text-sm text-dim">
            Your password has been reset. You can now sign in with your new
            password.
          </p>
          <Button className="w-full" onClick={() => router.push("/login")}>
            Go to sign in
          </Button>
        </>
      ) : (
        <>
          <p className="mb-7 text-sm text-dim">Choose a new password.</p>

          {err && (
            <p className="mb-4 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
              {err}
            </p>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="password">New password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                {...register("password")}
              />
              {errors.password && (
                <p className="text-xs text-danger">{errors.password.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm">Confirm password</Label>
              <Input
                id="confirm"
                type="password"
                autoComplete="new-password"
                {...register("confirm")}
              />
              {errors.confirm && (
                <p className="text-xs text-danger">{errors.confirm.message}</p>
              )}
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Resetting…" : "Reset password"}
            </Button>
          </form>
        </>
      )}
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="p-16 text-dim">Loading…</div>}>
      <ResetInner />
    </Suspense>
  );
}

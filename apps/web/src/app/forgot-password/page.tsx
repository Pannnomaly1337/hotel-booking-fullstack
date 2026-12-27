"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api } from "@/lib/api";
import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const schema = z.object({ email: z.string().email("Invalid email") });
type FormValues = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (v: FormValues) => {
    setErr(null);
    try {
      await api.post("/users/auth/cookie/forgot-password", v);
      setSent(true);
    } catch {
      setErr("Something went wrong. Please try again.");
    }
  };

  return (
    <AuthShell tab="login">
      <h2 className="mb-2 font-display text-2xl font-semibold">Forgot password</h2>

      {sent ? (
        <>
          <p className="mb-7 text-sm text-dim">
            If an account exists for that email, we&apos;ve sent a link to reset
            your password. Check your inbox (and your spam folder).
          </p>
          <Link href="/login" className="font-semibold text-brand">
            ← Back to sign in
          </Link>
        </>
      ) : (
        <>
          <p className="mb-7 text-sm text-dim">
            Enter your email and we&apos;ll send you a reset link.
          </p>

          {err && (
            <p className="mb-4 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
              {err}
            </p>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-xs text-danger">{errors.email.message}</p>
              )}
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Sending…" : "Send reset link"}
            </Button>
          </form>

          <p className="mt-7 text-center text-sm text-dim">
            Remembered it?{" "}
            <Link href="/login" className="font-semibold text-brand">
              Sign in
            </Link>
          </p>
        </>
      )}
    </AuthShell>
  );
}

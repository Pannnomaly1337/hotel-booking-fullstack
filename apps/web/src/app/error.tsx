"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center px-6 py-20 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-danger/15 text-3xl font-bold text-danger">
        !
      </div>
      <h1 className="mt-5 font-display text-2xl font-bold text-fg">
        Something went wrong
      </h1>
      <p className="mt-2 max-w-md text-sm text-dim">
        An unexpected error occurred. You can try again, or head back home.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Button onClick={reset}>Try again</Button>
        <Link href="/" className={cn(buttonVariants({ variant: "secondary" }))}>
          Back to home
        </Link>
      </div>
    </main>
  );
}

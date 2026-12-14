import Link from "next/link";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <>
      <SiteNav />
      <main className="flex min-h-[60vh] flex-col items-center justify-center px-6 py-20 text-center">
        <p className="font-display text-7xl font-bold text-brand">404</p>
        <h1 className="mt-4 font-display text-2xl font-bold text-fg">
          Page not found
        </h1>
        <p className="mt-2 max-w-md text-sm text-dim">
          The page you&apos;re looking for doesn&apos;t exist or may have moved.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link href="/" className={cn(buttonVariants())}>
            Back to home
          </Link>
          <Link
            href="/rooms"
            className={cn(buttonVariants({ variant: "secondary" }))}
          >
            Browse rooms
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function CtaBanner({
  title,
  desc,
  label = "Find your room",
  href = "/rooms",
}: {
  title: string;
  desc: string;
  label?: string;
  href?: string;
}) {
  return (
    <section className="px-6 pb-24 pt-12 md:px-18">
      <div className="rounded-3xl bg-gradient-to-br from-brand-dark to-brand p-16 text-center">
        <h2 className="mb-4 font-display text-4xl font-bold text-ink">{title}</h2>
        <p className="mb-7 text-lg text-ink/80">{desc}</p>
        <Link
          href={href}
          className={cn(
            buttonVariants({ size: "lg", pill: true }),
            "group cursor-pointer border-0 bg-ink text-fg transition-transform hover:scale-[1.03]",
          )}
        >
          {label}
          <ArrowRight
            className="h-4 w-4 transition-transform group-hover:translate-x-1"
            strokeWidth={2}
          />
        </Link>
      </div>
    </section>
  );
}

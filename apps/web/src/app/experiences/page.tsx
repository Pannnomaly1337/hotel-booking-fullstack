import type { Metadata } from "next";
import Link from "next/link";
import {
  Wine,
  Waves,
  Coffee,
  Flower2,
  Trees,
  Map,
  Sunrise,
  Sun,
  Moon,
} from "lucide-react";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Experiences · Aurelia",
  description:
    "Rooftop cocktails, a quiet pool, all-day breakfast, and a neighbourhood worth wandering — the small pleasures of a stay at Aurelia, Bangkok.",
};

const experiences = [
  {
    icon: Wine,
    tint: "#2a1e46",
    title: "Rooftop bar",
    desc: "Cocktails and small plates over the skyline, from golden hour till late.",
  },
  {
    icon: Waves,
    tint: "#1b2740",
    title: "Pool & terrace",
    desc: "A quiet lap pool and sun loungers, shaded in the afternoon.",
  },
  {
    icon: Coffee,
    tint: "#2a2340",
    title: "All-day breakfast",
    desc: "Fresh coffee, Thai and Western plates — served any hour you wake up.",
  },
  {
    icon: Flower2,
    tint: "#2b1e3a",
    title: "Spa & wellness",
    desc: "In-room massage and a small sauna to unwind after a day in the city.",
  },
  {
    icon: Trees,
    tint: "#1f2a1e",
    title: "Courtyard garden",
    desc: "The original townhouse courtyard — shaded, green, and made for slow mornings.",
  },
  {
    icon: Map,
    tint: "#2a2340",
    title: "Neighbourhood guide",
    desc: "Our team's own map of the lanes around us — food, markets, and quiet corners.",
  },
];

const day = [
  {
    icon: Sunrise,
    label: "Morning",
    desc: "Breakfast in the courtyard, then a swim before the heat.",
  },
  {
    icon: Sun,
    label: "Afternoon",
    desc: "Wander the neighbourhood, or a massage and a nap.",
  },
  {
    icon: Moon,
    label: "Evening",
    desc: "Cocktails on the rooftop as the city lights come on.",
  },
];

export default function ExperiencesPage() {
  return (
    <>
      <SiteNav />

      <main>
        <section className="px-6 md:px-18">
          <div className="relative mt-9 flex min-h-[420px] flex-col justify-center overflow-hidden rounded-3xl border border-border bg-surface-2 p-10 md:p-18">
            <div className="pointer-events-none absolute -right-20 -top-28 h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(142,110,242,0.28),transparent_70%)]" />
            <div className="relative max-w-2xl">
              <div className="mb-5 inline-block text-xs font-semibold uppercase tracking-[3px] text-brand-light">
                Experiences
              </div>
              <h1 className="mb-5 font-display text-5xl font-bold leading-[1.04] md:text-6xl">
                Small pleasures,
                <br />
                all day long.
              </h1>
              <p className="max-w-md text-lg leading-relaxed text-muted">
                A stay at Aurelia is more than a room. From rooftop evenings to
                quiet mornings in the courtyard, here&apos;s what fills the time
                between.
              </p>
            </div>
          </div>
        </section>

        <section className="px-6 py-14 md:px-18">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {experiences.map((e) => (
              <div
                key={e.title}
                className="overflow-hidden rounded-2xl border border-border bg-surface"
              >
                <div
                  className="flex h-40 items-center justify-center"
                  style={{ backgroundColor: e.tint }}
                >
                  <e.icon
                    className="h-9 w-9 text-brand-light"
                    strokeWidth={1.6}
                  />
                </div>
                <div className="p-6">
                  <h3 className="mb-1.5 font-display text-lg font-semibold">
                    {e.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-dim">{e.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="px-6 py-10 md:px-18">
          <div className="mb-8">
            <div className="mb-3 text-xs font-semibold uppercase tracking-[3px] text-brand">
              A day at Aurelia
            </div>
            <h2 className="font-display text-4xl font-semibold">
              From sunrise to the rooftop
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {day.map((d) => (
              <div
                key={d.label}
                className="rounded-2xl border border-border bg-surface p-7"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#211a36]">
                  <d.icon className="h-5 w-5 text-brand-light" strokeWidth={1.8} />
                </div>
                <h3 className="mb-1.5 text-base font-semibold">{d.label}</h3>
                <p className="text-sm leading-relaxed text-dim">{d.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="px-6 pb-24 pt-12 md:px-18">
          <div className="rounded-3xl bg-gradient-to-br from-brand-dark to-brand p-16 text-center">
            <h2 className="mb-4 font-display text-4xl font-bold text-ink">
              Make a weekend of it
            </h2>
            <p className="mb-7 text-lg text-ink/80">
              Book direct for the best rate and a late checkout.
            </p>
            <Link href="/rooms">
              <Button
                variant="secondary"
                size="lg"
                pill
                className="border-0 bg-ink text-fg"
              >
                Find your room
              </Button>
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}

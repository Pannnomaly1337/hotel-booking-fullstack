import type { Metadata } from "next";
import Link from "next/link";
import { Moon, HandHeart, MapPin, Clock, Navigation } from "lucide-react";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Our Story · Aurelia",
  description:
    "Aurelia is a small boutique hotel in Bangkok, built around rest — eighteen light-filled rooms, a rooftop bar, and a team that remembers how you take your coffee.",
};

const stats = [
  { value: "18", label: "Rooms" },
  { value: "2019", label: "Established" },
  { value: "4.8", label: "Guest rating" },
  { value: "Bangkok", label: "Thailand" },
];

const values = [
  {
    icon: Moon,
    title: "Built around rest",
    desc: "Quiet floors, blackout rooms, and mornings that never rush you. Everything here is designed to help you slow down.",
  },
  {
    icon: HandHeart,
    title: "Service that remembers",
    desc: "A small team means real familiarity — your name, your floor, and how you take your coffee.",
  },
  {
    icon: MapPin,
    title: "Rooted in Bangkok",
    desc: "A restored townhouse in a leafy lane, close to the city yet tucked away from its noise.",
  },
];

const location = [
  {
    icon: MapPin,
    title: "Where we are",
    desc: "A quiet lane off Sukhumvit, Watthana, Bangkok 10110.",
  },
  {
    icon: Navigation,
    title: "Getting here",
    desc: "A 7-minute walk from BTS Thong Lo, or about 35 minutes from Suvarnabhumi Airport.",
  },
  {
    icon: Clock,
    title: "Front desk",
    desc: "Open 24 hours. Check-in from 2:00 PM, check-out by 12:00 PM.",
  },
];

export default function AboutPage() {
  return (
    <>
      <SiteNav />

      <main>
        <section className="px-6 md:px-18">
          <div className="relative mt-9 flex min-h-[420px] flex-col justify-center overflow-hidden rounded-3xl border border-border bg-surface-2 p-10 md:p-18">
            <div className="pointer-events-none absolute -right-20 -top-28 h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(142,110,242,0.28),transparent_70%)]" />
            <div className="relative max-w-2xl">
              <div className="mb-5 inline-block text-xs font-semibold uppercase tracking-[3px] text-brand-light">
                Our story
              </div>
              <h1 className="mb-5 font-display text-5xl font-bold leading-[1.04] md:text-6xl">
                A small hotel
                <br />
                built around rest.
              </h1>
              <p className="max-w-md text-lg leading-relaxed text-muted">
                Aurelia began as a single restored townhouse in a quiet lane.
                Today it&apos;s eighteen rooms, a rooftop under the stars, and a
                team that treats every stay as its own.
              </p>
            </div>
          </div>
        </section>

        <section className="px-6 py-14 md:px-18">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {stats.map((s) => (
              <div
                key={s.label}
                className="rounded-2xl border border-border bg-surface p-7 text-center"
              >
                <p className="font-display text-3xl font-bold text-brand-light">
                  {s.value}
                </p>
                <p className="mt-1 text-sm text-dim">{s.label}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="flex flex-wrap items-center gap-14 px-6 py-10 md:px-18">
          <div className="h-80 min-w-0 flex-[1_1_380px] rounded-3xl border border-border bg-[#1b1430]" />
          <div className="min-w-0 flex-[1_1_380px]">
            <div className="mb-4 text-xs font-semibold uppercase tracking-[3px] text-brand">
              How it started
            </div>
            <h2 className="mb-5 font-display text-4xl font-semibold leading-tight">
              One townhouse, one idea
            </h2>
            <p className="mb-5 text-base leading-loose text-muted">
              We bought a tired old townhouse because it had good bones and a
              courtyard that caught the afternoon light. The idea was simple: a
              place to actually rest, not just sleep between meetings.
            </p>
            <p className="text-base leading-loose text-muted">
              Room by room, we restored it — keeping the original teak where we
              could, adding quiet air and soft beds where we couldn&apos;t. The
              rooftop came last, and it&apos;s where most guests end their day.
            </p>
          </div>
        </section>

        <section className="px-6 py-10 md:px-18">
          <div className="mb-8">
            <div className="mb-3 text-xs font-semibold uppercase tracking-[3px] text-brand">
              What we care about
            </div>
            <h2 className="font-display text-4xl font-semibold">
              The things that don&apos;t change
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {values.map((v) => (
              <div
                key={v.title}
                className="rounded-2xl border border-border bg-surface p-7"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#211a36]">
                  <v.icon className="h-5 w-5 text-brand-light" strokeWidth={1.8} />
                </div>
                <h3 className="mb-1.5 text-base font-semibold">{v.title}</h3>
                <p className="text-sm leading-relaxed text-dim">{v.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="px-6 py-10 md:px-18">
          <div className="mb-8">
            <div className="mb-3 text-xs font-semibold uppercase tracking-[3px] text-brand">
              Find us
            </div>
            <h2 className="font-display text-4xl font-semibold">
              In the heart of Bangkok
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {location.map((l) => (
              <div
                key={l.title}
                className="rounded-2xl border border-border bg-surface p-7"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#211a36]">
                  <l.icon className="h-5 w-5 text-brand-light" strokeWidth={1.8} />
                </div>
                <h3 className="mb-1.5 text-base font-semibold">{l.title}</h3>
                <p className="text-sm leading-relaxed text-dim">{l.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="px-6 pb-24 pt-12 md:px-18">
          <div className="rounded-3xl bg-gradient-to-br from-brand-dark to-brand p-16 text-center">
            <h2 className="mb-4 font-display text-4xl font-bold text-ink">
              Come stay with us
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

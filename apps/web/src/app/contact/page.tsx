import type { Metadata } from "next";
import { Phone, Mail, Instagram, MapPin, Clock, Navigation } from "lucide-react";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { CtaBanner } from "@/components/cta-banner";

export const metadata: Metadata = {
  title: "Contact · Aurelia",
  description:
    "Get in touch with Aurelia — call, email, or drop by our front desk in Watthana, Bangkok. Open 24 hours.",
};

const channels = [
  {
    icon: Phone,
    title: "Call us",
    value: "+66 2 000 0000",
    href: "tel:+6620000000",
    note: "Front desk, 24 hours",
  },
  {
    icon: Mail,
    title: "Email us",
    value: "stay@aurelia.co",
    href: "mailto:stay@aurelia.co",
    note: "We reply within a day",
  },
  {
    icon: Instagram,
    title: "Follow us",
    value: "@aureliahotel",
    href: "https://instagram.com/aureliahotel",
    note: "Rooms, rooftop & more",
  },
];

const visit = [
  {
    icon: MapPin,
    title: "Address",
    desc: "A quiet lane off Sukhumvit, Watthana, Bangkok 10110.",
  },
  {
    icon: Navigation,
    title: "Getting here",
    desc: "7-minute walk from BTS Thong Lo · ~35 minutes from Suvarnabhumi Airport.",
  },
  {
    icon: Clock,
    title: "Front desk hours",
    desc: "Open 24 hours. Check-in from 2:00 PM, check-out by 12:00 PM.",
  },
];

export default function ContactPage() {
  return (
    <>
      <SiteNav />

      <main>
        <section className="px-6 md:px-18">
          <div className="relative mt-9 flex min-h-[360px] flex-col justify-center overflow-hidden rounded-3xl border border-border bg-surface-2 p-10 md:p-18">
            <div className="pointer-events-none absolute -right-20 -top-28 h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(142,110,242,0.28),transparent_70%)]" />
            <div className="relative max-w-2xl">
              <div className="mb-5 inline-block text-xs font-semibold uppercase tracking-[3px] text-brand-light">
                Contact
              </div>
              <h1 className="mb-5 font-display text-5xl font-bold leading-[1.04] md:text-6xl">
                Get in touch.
              </h1>
              <p className="max-w-md text-lg leading-relaxed text-muted">
                Questions about a stay, a special request, or just saying hello —
                we&apos;re here around the clock.
              </p>
            </div>
          </div>
        </section>

        <section className="px-6 py-14 md:px-18">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {channels.map((c) => (
              <a
                key={c.title}
                href={c.href}
                target={c.href.startsWith("http") ? "_blank" : undefined}
                rel={c.href.startsWith("http") ? "noopener noreferrer" : undefined}
                className="group rounded-2xl border border-border bg-surface p-7 transition-colors hover:border-brand/60"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#211a36]">
                  <c.icon className="h-5 w-5 text-brand-light" strokeWidth={1.8} />
                </div>
                <h3 className="mb-1 text-base font-semibold">{c.title}</h3>
                <p className="font-display text-lg font-semibold text-brand-light">
                  {c.value}
                </p>
                <p className="mt-1 text-sm text-dim">{c.note}</p>
              </a>
            ))}
          </div>
        </section>

        <section className="px-6 py-10 md:px-18">
          <div className="mb-8">
            <div className="mb-3 text-xs font-semibold uppercase tracking-[3px] text-brand">
              Visit us
            </div>
            <h2 className="font-display text-4xl font-semibold">
              Find your way to Aurelia
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {visit.map((v) => (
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

        <CtaBanner
          title="Ready to book?"
          desc="Reserve direct for the best rate and a late checkout."
        />
      </main>

      <SiteFooter />
    </>
  );
}

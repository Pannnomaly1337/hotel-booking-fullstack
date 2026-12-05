import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-inset px-6 pb-9 pt-14 text-dim md:px-18">
      <div className="flex flex-wrap justify-between gap-8 border-b border-border pb-8">
        <div className="max-w-xs">
          <div className="mb-3.5 font-display text-xl font-bold tracking-wide text-fg">
            AURELIA
          </div>
          <p className="text-sm leading-relaxed">
            A small hotel built around rest. Bangkok, Thailand.
          </p>
        </div>
        <div className="flex flex-wrap gap-16">
          <div>
            <div className="mb-3.5 text-xs font-semibold uppercase tracking-wide text-brand-light">
              Visit
            </div>
            <div className="flex flex-col gap-1 text-sm leading-loose">
              <Link href="/rooms" className="transition-colors hover:text-fg">
                Rooms
              </Link>
              <Link href="/about" className="transition-colors hover:text-fg">
                Our Story
              </Link>
              <Link
                href="/experiences"
                className="transition-colors hover:text-fg"
              >
                Experiences
              </Link>
            </div>
          </div>
          <div>
            <div className="mb-3.5 text-xs font-semibold uppercase tracking-wide text-brand-light">
              Reach us
            </div>
            <div className="text-sm leading-loose">
              +66 2 000 0000
              <br />
              stay@aurelia.co
              <br />
              @aureliahotel
            </div>
          </div>
        </div>
      </div>
      <div className="pt-6 text-xs text-faint">
        © 2026 Aurelia Hotel · All rights reserved
      </div>
    </footer>
  );
}

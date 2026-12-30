# Aurelia 🏨

> A full-stack **hotel booking & property-management system** — guests browse and book rooms online, staff run the property from a role-based back office.

Built as a production-grade portfolio project and migrated from a legacy MERN stack to a modern, type-safe, monorepo architecture.

![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)
![NestJS](https://img.shields.io/badge/NestJS-10-E0234E?logo=nestjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Prisma-4169E1?logo=postgresql&logoColor=white)
![Stripe](https://img.shields.io/badge/Payments-Stripe-635BFF?logo=stripe&logoColor=white)

**🔗 Live demo:** https://hotel-booking-fullstack-tau.vercel.app
**👤 Try it (guest account):** `customer@hotel.local` / `Customer12345`

![Home page](docs/screenshots/home.png)

---

## Overview

Aurelia is a boutique-hotel platform with two sides:

- **Guest site** — a public, SEO-friendly catalog where visitors search availability by date, view room details with photos and reviews, see a live price preview, and book & pay with Stripe.
- **Back office** (`/manage`) — a role-based admin area where staff manage rooms, dynamic pricing, media, bookings, reviews, and view analytics & an audit trail.

The data model (users ↔ bookings ↔ rooms) is strongly relational, so the project moved the original MongoDB document store to **PostgreSQL + Prisma**, split a two-repo codebase into a **pnpm + Turborepo monorepo** with shared types, and closed a set of security gaps along the way (see [`docs/SECURITY.md`](docs/SECURITY.md)).

| | Before (legacy) | After (this project) |
|---|---|---|
| Frontend | Vite + React + React Router (JS) | **Next.js 15** (App Router, TypeScript, SSR) |
| Backend | Express + Mongoose (JS) | **NestJS 10** (TypeScript) |
| Database | MongoDB (NoSQL) | **PostgreSQL + Prisma** (Neon) |
| Structure | 2 separate repos | **pnpm + Turborepo** monorepo + shared types |
| Payments | — | **Stripe** |
| Media | local uploads | **Cloudinary** (signed direct upload) |
| Infra | — | **Vercel** (web) · **Render** (api) · **Docker** (local) |

---

## Screenshots

| Room catalog (SSR) | Room detail & booking |
|---|---|
| ![Rooms](docs/screenshots/rooms.png) | ![Room detail](docs/screenshots/room-detail.png) |

| Admin analytics | Dynamic pricing |
|---|---|
| ![Analytics](docs/screenshots/manage-analytics.png) | ![Pricing](docs/screenshots/manage-pricing.png) |

---

## Tech stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 15 (App Router, React 19), TypeScript, Tailwind CSS, TanStack Query, React Hook Form + Zod |
| **Backend** | NestJS 10, Prisma 6, class-validator, Passport JWT |
| **Database** | PostgreSQL (Neon) |
| **Payments** | Stripe |
| **Media** | Cloudinary (signed direct upload) |
| **Email** | Resend (transactional) |
| **Monorepo** | pnpm workspaces + Turborepo, shared `@repo/types` |
| **Testing** | Jest |
| **Infra** | Vercel (web), Render (api), Docker Compose (local) |

---

## Features

### For guests
- **SEO-friendly room catalog** — server-rendered list and detail pages with per-room metadata
- **Availability search** — pick dates & guests; see which room types are available and how many are left
- **Live price preview** — nightly rate × stay, recalculated as dates change (driven by the pricing engine, not the client)
- **Booking & payment** — reserve a room and pay securely with Stripe, with a price-drift safeguard at checkout
- **Guest reviews** — write, edit (within a window), filter by rating, and sort
- **Account** — register / login / password reset, and a "My bookings" area
- **Cancellation-policy consent** — explicit clickwrap recorded with the booking

### For staff & admins (`/manage`)
- **Role-based back office** — `admin`, `manager`, `frontdesk`, `housekeeping`, `customer`, each with scoped access
- **Rooms & room types** — full CRUD, archive, amenities
- **Dynamic pricing** — pricing rules & settings that drive quotes and the guest price preview
- **Media management** — upload room images straight to Cloudinary (signed, role-checked), set cover, reorder
- **Analytics dashboard** — occupancy & booking metrics
- **Audit log** — who changed what, when
- **Front-desk tools** — walk-in bookings
- **Settings** — hotel-wide configuration

---

## Architecture highlights

The engineering decisions behind the project (the "why", with trade-offs, are documented in depth in the project's `EXPLAINED` notes):

- **Monorepo with shared types** — `packages/types` is the single source of truth for DTOs/enums used by both the API and the web app, so a contract change is a compile error on both sides, not a runtime surprise.
- **SSR + ISR for the public catalog** — `/rooms` and `/rooms/[slug]` are Server Components that fetch on the server, so the HTML ships with real content. This eliminated layout shift (CLS `0.5+ → 0`) and sped up LCP, while interactive bits (search, booking form, review filters) stay as small client islands. Lighthouse: **≥90 across Performance / Accessibility / Best Practices / SEO**.
- **Auth & RBAC** — JWT access/refresh tokens in httpOnly cookies with refresh rotation; app-wide guard chain (`Throttler → JwtAuth → Roles`), `@Public()` / `@Roles()` decorators, and ownership checks. Business rules (pricing, availability) live on the server only.
- **Dynamic pricing engine** — quotes are computed server-side so the guest preview and the final charge use one source of truth; a drift check protects the guest if the price changes mid-booking.
- **Stripe payments** — booking → payment intent → confirmation, with server-verified amounts.
- **Cloudinary signed direct upload** — the browser uploads image bytes straight to Cloudinary using a short-lived signature minted by the API (role-checked), keeping large files off the API server and the secret on the server.
- **Audit logging** — mutations record an actor + action for traceability.

---

## Repository structure

```
hotel-booking-fullstack/
├── apps/
│   ├── api/                      # NestJS backend
│   │   ├── prisma/               # schema.prisma + seed
│   │   └── src/
│   │       ├── common/           # guards, decorators, filters
│   │       ├── config/           # env validation
│   │       ├── prisma/           # PrismaService
│   │       └── modules/          # auth, users, rooms, bookings,
│   │                             # pricing, payments, reviews,
│   │                             # analytics, audit, mail, settings
│   └── web/                      # Next.js frontend (App Router)
│       └── src/
│           ├── app/              # routes (public + /manage back office)
│           ├── components/       # UI + feature components
│           ├── contexts/         # auth provider
│           └── lib/              # api client, server-fetch, hooks, utils
├── packages/
│   └── types/                    # shared TypeScript types/enums (FE + BE)
├── docs/                         # SECURITY, DEPLOYMENT
├── docker-compose.yml            # local Postgres + api + web
├── render.yaml                   # Render blueprint (api)
└── turbo.json
```

---

## Getting started

### Prerequisites
- Node.js 20+ and **pnpm** 9+
- A PostgreSQL database (local, Docker, or a Neon branch)
- Docker (optional, for the one-command local setup)

### First-time setup: create the initial migration
The repo ships with `schema.prisma` but **no migration files** (they're generated against a real database). Create the first migration once, then commit it — Docker and Render apply it automatically afterwards.

```bash
pnpm install
cp .env.example .env          # set JWT_SECRET; default DATABASE_URL points at local docker Postgres
docker compose up -d db       # start just Postgres
pnpm --filter @repo/api exec prisma migrate dev --name init
git add apps/api/prisma/migrations && git commit -m "Add initial migration"
```

### Option A — local with Docker (one command)
Spins up Postgres, the API (migrated + seeded), and the web app:

```bash
cp .env.example .env
# generate a JWT_SECRET:
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

docker compose up --build
```
- Web → http://localhost:3001
- API → http://localhost:3000/api/v1

### Option B — local without Docker
```bash
pnpm install
cp .env.example .env           # set DATABASE_URL + DIRECT_URL + JWT_SECRET
pnpm db:migrate                # prisma migrate dev
pnpm db:seed                   # seed rooms + accounts
echo 'API_ORIGIN="http://localhost:3000"' > apps/web/.env.local
pnpm dev                       # run web + api
```

See [`.env.example`](.env.example) (and the per-app examples in `apps/api` / `apps/web`) for all variables, and [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for deploying to Neon + Render + Vercel.

---

## Scripts (from repo root)

| Command | What it does |
|---|---|
| `pnpm dev` | Run web + api in watch mode (Turborepo) |
| `pnpm build` | Build both apps |
| `pnpm lint` | Lint all packages |
| `pnpm db:migrate` | Create/apply a Prisma migration (dev) |
| `pnpm db:seed` | Seed rooms + demo accounts |
| `pnpm db:studio` | Open Prisma Studio |
| `pnpm format` | Prettier |

---

## Testing

```bash
pnpm --filter @repo/api test        # API unit tests (Jest)
pnpm --filter @repo/api test:cov    # with coverage
pnpm --filter web test              # web tests (Jest)
```

---

## Deployment

The app runs on a free-tier-friendly split:
- **Database** → Neon (PostgreSQL)
- **API** → Render (blueprint in [`render.yaml`](render.yaml))
- **Web** → Vercel

Full step-by-step guide: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

---

## Documentation

- [`docs/SECURITY.md`](docs/SECURITY.md) — security gaps found in the original backend, how each is fixed, and the full endpoint auth matrix
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — deploy to Neon + Render + Vercel

---

## Demo accounts

The live demo above uses the **guest** account:

| Role | Email | Password |
|---|---|---|
| Guest (customer) | `customer@hotel.local` | `Customer12345` |

Seeding a local instance also creates `admin`, `manager`, `frontdesk`, and `housekeeping` accounts — see [`apps/api/prisma/seed.ts`](apps/api/prisma/seed.ts). Change all seeded credentials before any real deployment (`SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`).

---

## Author

**Supawith Jangtrakul (Pann)** — [GitHub](https://github.com/Pannnomaly1337)

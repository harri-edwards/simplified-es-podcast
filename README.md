# Face Angle Control

A mobile-first PWA for practising and tracking golf **clubface-angle control**.
Differential, bucketed practice with a randomised bag draw. Hit-rate is tracked
**per club and per level** over time.

Built from [`faceangleappspec.md`](./faceangleappspec.md).

> **Note on this repo:** this app was scaffolded into the `simplified-es-podcast`
> repository because the session lacked permission to create a new GitHub repo.
> It's a self-contained project (its own `package.json`, `src/`, `prisma/`) and
> can be lifted into a dedicated repo unchanged. The unrelated podcast files at
> the repo root are left untouched.

---

## What it does

- **Google sign-in** (multi-user; you only see your own history). A local
  **guest** login is available automatically when Google isn't configured, so
  the app runs with zero OAuth setup.
- **Practice loop:** pick a bag → shots-per-club → level, then the app deals a
  **round-robin draw** (each pass is the full bag in a fresh random order; passes
  = shots-per-club). Each shot **calls a target bucket**; you log the **actual
  face angle in degrees**.
- **Difficulty ladder** with half-open, lower-inclusive bins:
  - **L1 – Sign** (2): closed `<0`, open `≥0`
  - **L2 – 3-bucket** (±1.5° square band)
  - **L3 – 5-bucket** (edges at ±1°, ±3°)
- **Scoring:** hit-rate (% of shots landing in the called bucket), per club, per
  level. Raw degrees are stored for every shot so buckets can be re-derived
  later. Nothing is normalised or pooled.
- **Tracking:** per-club **rolling hit-rate** line (default last ~30 shots at the
  selected level) with faint per-session dots, a session list, and per-session
  shot-by-shot detail with notes + cue tag.
- **Mobile-first / PWA:** portrait-first, big tap targets, the hot logging screen
  is one-handed with a **degree dial** (drag or ± steppers, never a full
  keyboard), add-to-home-screen, and **offline-first saving** — a finished
  session is stored locally and synced when the connection returns.

## Tech stack

| Concern | Choice |
|---|---|
| Framework | Next.js 15 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4, custom design tokens (light/dark) |
| Auth | Auth.js (NextAuth v5) — Google + guest fallback |
| Data | Prisma ORM (SQLite for dev, swap to Postgres for prod) |
| Charts | Hand-rolled SVG (no chart lib — stays light on mobile) |
| Offline | localStorage queue + service worker app shell |
| Tests | Vitest (bucketing, draw, stats — the scoring-critical logic) |

## Getting started

```bash
npm install
cp .env.example .env        # fill in AUTH_SECRET (npx auth secret)
npx prisma migrate dev      # create the local SQLite db
npm run dev                 # http://localhost:3000
```

With no Google credentials set you'll land on **Continue as guest** and can use
the whole app immediately.

### Enable Google sign-in

1. Create an OAuth client at <https://console.cloud.google.com/apis/credentials>.
2. Authorised redirect URI (dev): `http://localhost:3000/api/auth/callback/google`
3. Put the values in `.env`:
   ```
   AUTH_GOOGLE_ID="…"
   AUTH_GOOGLE_SECRET="…"
   ```
   The guest login disables itself automatically once Google is configured (and
   in production regardless).

## Scripts

```bash
npm run dev        # dev server
npm run build      # prisma generate + migrate deploy + next build
npm start          # production server
npm test           # vitest (scoring logic)
npm run db:studio  # inspect the database
```

## Production notes

- **Database:** set `provider = "postgresql"` in `prisma/schema.prisma`, point
  `DATABASE_URL` at Postgres, and `prisma migrate deploy` on release. The
  `build` script already runs migrations.
- **Auth:** set `AUTH_SECRET`, the Google credentials, and (if your host needs
  it) `AUTH_URL`. Add the production redirect URI in the Google console.
- **PWA:** the service worker only registers in production builds. Icons and the
  web manifest live in `public/`.

## Project layout

```
src/
  lib/            pure domain logic (framework-free, unit-tested)
    buckets.ts      difficulty ladder + bucketing
    draw.ts         round-robin bag draw + called buckets
    stats.ts        hit-rate, rolling line, session dots
    clubs.ts        club catalogue + default bag
    sessions.ts     server-side data access (Prisma ↔ records)
    validation.ts   zod request validation
    offline.ts      localStorage queue + active-run persistence
  auth.ts         Auth.js config (Google + guest)
  components/     providers (history/run), dial, chart, zone bar, nav
  app/
    (app)/        Home, Progress, session detail — tabbed, auth-guarded
    (session)/    setup → play → summary — full-screen flow
    login/        Google / guest sign-in
    api/          /api/sessions, /api/auth
prisma/           schema + migrations
```

## Deliberately out of v1

Auto-staircase promotion, continuous (RMSE) mode, CSV/GCQuad import, a pooled
session headline number, and the no-back-to-back-repeats draw guard — all noted
in the spec as later work.

# Verdant Villa: website and owner dashboard

This is the public website and private owner dashboard for **Verdant Villa**, a 3-bedroom holiday villa for 12 guests in Kashele, near Karjat, Maharashtra.
- **Owner:** not a developer. Keep everything simple to run, and explain any change in plain language.
- **Account setup:** step-by-step instructions are in `SETUP_GUIDE.md`.

## Tech stack
| Area | Choice |
|---|---|
| Framework | Next.js 16 (App Router, TypeScript), one app for the site and the dashboard. **Read `node_modules/next/dist/docs/` before using Next APIs.** v16 differs from older versions: `middleware.ts` is now `src/proxy.ts`, and `params`/`searchParams`/`cookies()` are async. |
| Styling | Tailwind CSS v4. The theme tokens and reusable `@utility` classes (`btn-primary`, `card`, `field`, …) live in `src/app/globals.css`. Custom classes must be `@utility` blocks, not `@layer components`, or `@apply` breaks. |
| Fonts | Cormorant Garamond (headings) and Inter (body), self-hosted via `@fontsource-variable/*` |
| Database | PostgreSQL through Prisma 7, using the `prisma-client` generator and the `@prisma/adapter-pg` driver adapter.<br>The client is generated into `src/generated/prisma` (gitignored).<br>`prisma.config.ts` holds the DB URL. |
| Media | Cloudinary. The browser uploads directly using a signed request (`src/lib/cloudinary-server.ts`). `next/image` uses a custom loader (`src/lib/image-loader.ts`) so Cloudinary does all resizing and format conversion. |
| Auth | One owner account from the `ADMIN_EMAIL` and `ADMIN_PASSWORD` env vars.<br>Sessions are a signed HS256 JWT cookie (`jose`, `SESSION_SECRET`), checked in two places: `src/proxy.ts` and `requireAdmin()` in every admin page and server action.<br>Login is rate-limited through the `RateLimit` table. |
| Alerts | `src/lib/notify/`: WhatsApp through CallMeBot (swappable in `whatsapp.ts`), email through the Resend REST API. They run in `after()` so forms respond instantly. |
| Hosting | Render (`render.yaml`): web service (starter) and Postgres (basic-256mb) in Singapore. The `preDeployCommand` runs migrations and the idempotent seed. |
| Tests | Vitest (`tests/`), with `server-only` stubbed in `vitest.config.mts` |

## Project layout
```
src/app/(site)/        public pages: home (+ offer banner), gallery, videos, availability (+ booking request and promo code actions), offers, contact, privacy
src/app/admin/login    login page
src/app/admin/(dash)/  dashboard pages: overview, bookings, calendar, pricing, offers, enquiries, media, settings
src/app/admin/actions/ server actions; each one calls requireAdmin() first
src/app/api/health     Render health check
src/app/api/calendar/[file]  private .ics feed for Airbnb (/api/calendar/<icalExportToken>.ics, DIRECT blocks only)
src/lib/pricing/       pure, browser-safe: dates.ts (YYYY-MM-DD strings, IST), engine.ts (night rates, demand, discounts, quote), draft.ts (form → draft config for previews), format.ts (₹)
src/lib/calendar/      ical.ts (parse/build), airbnb-map.ts (events → blocks), airbnb-sync.ts (fetch + replace, server-only)
src/lib/booking.ts     server loaders: getBookingSettings, getPricingConfig, getPreviewContext, getBusyNights, findClash
src/lib/offers.ts      server loaders: live offers, public offers (banner/Offers page), promo code lookup
src/components/site/   public UI     src/components/admin/  dashboard UI
src/lib/               db, env, auth, settings, media queries, cloudinary, notify, validation
prisma/schema.prisma   database tables     prisma/seed.ts  first-run data (safe to re-run)
prisma/starter-photos/ the owner's villa photos + manifest.json (file, category, title, alt, isHero)
prisma/import-starter-photos.ts  uploads manifest photos to Cloudinary on deploy (once each)
src/lib/defaults.ts    starting villa details and categories (used by the seed only)
```

## Conventions
- **Owner-editable text** lives in the `SiteSettings` row (id = 1), read with `getSettings()`. Never hard-code villa details in pages; add a settings field instead.
- **Data helpers** (`getSettings`, `src/lib/media.ts`) call `await connection()`, so pages render per request and never at build time (the DB isn't available during the Render build).
- **Menu items** for optional sections appear only when content exists (see `src/app/(site)/layout.tsx`).
- **Forms** use server actions and `useActionState`. On error, return the submitted `values` and use them as `defaultValue`, because React 19 resets forms after an action.
- **Starter photos:** the seed calls `importStarterPhotos()` on every deploy. Each photo is imported once and remembered in `AppState` (`starterPhoto:<publicId>`), so photos the owner deletes never return. If Cloudinary isn't configured, the importer skips and retries on the next deploy, and it never fails the deploy. To add a photo, drop a lowercase-dashed file into `prisma/starter-photos/` and add a manifest line. `tests/starter-photos.test.ts` checks the manifest.
- **Dates in the booking code** are `YYYY-MM-DD` strings (`src/lib/pricing/dates.ts`); Postgres columns are `@db.Date`; convert with `fromISO`/`toISO`. "Today" is always `todayIST()`. A block's `endDate` is the check-out day (not a night).
- **Prices:** `src/lib/pricing/engine.ts` is the single source of truth (special date → season → weekday/weekend; Fri+Sat nights are weekend; min stay comes from the check-in night). The browser runs the same `quote()` for instant prices; server actions re-run it before saving. Seasons must not overlap. Price 0 = not set; the Availability page and menu item appear only when `pricesReady()`.
- **Price order (Phase 3):** base night price → high-demand increase (month's free nights below a threshold, counted over the bookable window) → **only the single biggest** of last-minute, long-stay and offers (owner's choice) → floor (`minNightPrice` caps the discount, never raises a price). Discounts apply to nightly prices only. Percent offers cover nights inside their stay dates; amount offers come off the whole stay. Only live offers **without** a code go to the browser in `PricingConfig.campaigns`; promo codes are checked by the rate-limited `checkPromoCode` action and re-checked on submit. The client sends `expectedTotal`; if demand pricing changed, the server refuses and tells the guest the new total.
- **Before/after previews:** every pricing form has an `onChange` that builds a draft with `src/lib/pricing/draft.ts` and renders `ChangePreview` (60 nights + a sample stay). Add the same to any new pricing form.
- **Airbnb sync has no cron job:** `syncAirbnbIfStale()` runs when the Availability page renders (in `after()`), before a booking request is accepted, when the dashboard calendar opens, and when Airbnb fetches our feed. A conditional update on `airbnbSyncedAt` stops concurrent syncs. Each sync replaces all `AIRBNB` blocks. "Not available" events that exactly match a `DIRECT` block are skipped (Airbnb echoing our feed back).
- **Secrets** come from environment variables only (`src/lib/env.ts`). Add every new one to `.env.example`, `render.yaml` (`sync: false`) and SETUP_GUIDE.md.
- Wherever the owner reads text, keep the wording simple and non-technical.

## Running locally
```bash
cp .env.example .env          # then fill in values (DATABASE_URL must point to a local Postgres)
npm install                   # also generates the Prisma client
npm run db:migrate            # create/update local tables
npm run db:seed               # starting settings + gallery categories
npm run dev                   # http://localhost:3000, dashboard at /admin
```
- **Checks:** `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`
- **Schema change:** edit `prisma/schema.prisma`, run `npm run db:migrate -- --name short_description` and commit the new folder in `prisma/migrations/`. Render applies it on the next deploy.

## Roadmap (phases)
1. ✅ Design, public pages, gallery, videos, media manager, owner login, enquiry alerts, Render deploy
2. ✅ Availability calendar, booking requests, Airbnb iCal sync (two-way), weekday/weekend + seasonal + date pricing, extra guest charge, cleaning fee, refundable deposit (Fri and Sat nights count as the weekend)
3. ✅ Offers (auto or promo code, Home banner + Offers page), last-minute / long-stay / high-demand rules, price floor, before/after previews (only the biggest discount applies; ₹ offers come off the whole stay)
4. Google Business Profile reviews and Instagram posts with approval queues (Render cron job)
5. Marketing attribution (UTM/gclid/fbclid), spend tracking, UTM link builder, consent-gated Meta Pixel / GA4 / Google Ads

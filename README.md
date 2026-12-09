# Kangroos Estate

Plot booking and inventory portal for **Kangroos Estate Pvt Ltd** (Changuail, Digra, Kharagpur).

Built with Next.js (static export for GitHub Pages) and Supabase (Auth, Postgres, Realtime, and Row Level Security).

## What's Inside

- **Interactive 1:1200 Plot Map (`/projects/kangroos-estate-flagship`)**: Zoomable SVG layout covering Blocks A–Q (199 plots), internal roads, and commercial blocks. Buyers can filter plots, check dimensions/pricing, and send booking requests, callbacks, or WhatsApp enquiries.
- **Customer Portal (`/dashboard`)**: Sign up, log in, reset password, and track submitted plot bookings, enquiries, and callback requests.
- **Admin Console (`/admin`)**: Manage plot statuses (`available`, `sold`, `reserved`, `blocked`), update prices, review incoming booking/enquiry/callback requests, and inspect activity logs.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your Supabase URL and publishable/anon key:
   ```bash
   cp .env.example .env.local
   ```
   *(Without `.env.local`, the app runs in browser preview mode using the built-in CAD seed data and `localStorage`.)*
3. Start the dev server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

## Supabase Setup

1. Create a Supabase project and run both SQL files in the **SQL Editor** in order:
   - `supabase/migrations/001_schema.sql`
   - `supabase/migrations/002_static_browser_rls.sql`
2. In **Authentication -> URL Configuration**, add your live `/login/` and `/reset-password/` URLs under **Redirect URLs**.
3. If you are seeding a fresh database locally, add `SUPABASE_SERVICE_ROLE_KEY` to `.env.local` (keep it out of Git and GitHub Actions) and run:
   ```bash
   node --env-file=.env.local scripts/seed-supabase.mjs
   ```

## GitHub Pages Deployment

The workflow in `.github/workflows/deploy-pages.yml` builds the static `out/` directory on pushes to `main` and publishes it to GitHub Pages.

1. In GitHub **Settings -> Pages**, set **Source** to **GitHub Actions**.
2. In **Settings -> Secrets and variables -> Actions -> Variables**, add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## Useful Commands

- `npm run dev` - start local dev server
- `npm run build` - build static export into `out/`
- `npm run lint` - run ESLint

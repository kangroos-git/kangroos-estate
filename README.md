# Kangroos Estate — Interactive Real Estate Plot Booking Platform

A static-exported (`output: 'export'`), monochrome editorial real estate plot-booking platform built for **Kangroos Estate Pvt Ltd** (Kharagpur, West Bengal), featuring a **1:1200 CAD-extracted interactive SVG plot layout** (Blocks A–Q, 189+ plots), customer portal, WhatsApp & callback workflows, and an administrative CRM & inventory console powered directly by **Supabase** from the browser for **GitHub Pages** hosting.

---

## Key Features

- **1:1200 Interactive CAD Plot Map (`/projects/kangroos-estate-flagship`)**
  - Digitized from the architectural CAD drawing: twin `5'×5'` entrance check posts, Kangaroo Market Blocks 1 & 2, Kangaroo Sculpture & Tower roundabout, `30'` central concrete spine road with `3'` drain line, `20'` internal concrete roads, Future Commercial Expansion Zones 1 & 2, and all **17 residential blocks (A–Q)**.
  - Zoom/pan/touch map with block quick-jump, plot search, corner/area filters, and semantic status colors (`Green` Available, `Red` Sold, `Yellow` Temporarily Reserved, `Blue` Selected, `Grey` Blocked).
  - Multi-plot selection calculator + 3-option request flow: **Request Booking**, **Request Callback**, and **WhatsApp Enquiry** (`wa.me/918670290777`).
- **Static GitHub Pages + Supabase Browser Architecture**
  - Builds to a pure static bundle in `out/` (`output: 'export'`, `trailingSlash: true`, `public/.nojekyll`) and includes `.github/workflows/deploy-pages.yml` for automated GitHub Pages deployment.
  - Connects directly from the browser to **Supabase (PostgreSQL + Auth + Realtime + RLS + PL/pgSQL RPCs)** when `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set.
  - Falls back to a browser preview store (`localStorage` + built-in CAD seed data) before Supabase keys are configured.
- **Customer Portal (`/dashboard`) & Admin Console (`/admin`)**
  - Customer registration, login, password reset, profile updates, booking tracking, and notifications.
  - Admin inventory management, CRM for bookings/enquiries/callbacks, visual layout editor, and audit logs protected by Supabase Auth & Row Level Security.

---

## Connecting Your Supabase Database

1. Create a project at [https://supabase.com](https://supabase.com).
2. Open **SQL Editor** in Supabase and run both migrations in order:
   - `supabase/migrations/001_schema.sql`
   - `supabase/migrations/002_static_browser_rls.sql`
3. In Supabase **Authentication → URL Configuration**, add your GitHub Pages URL (e.g. `https://<username>.github.io/<repo>/login/` and `https://<username>.github.io/<repo>/reset-password/`) to **Redirect URLs**.
4. Copy `.env.example` to `.env.local` and fill in your Supabase keys (keep `SUPABASE_SERVICE_ROLE_KEY` local-only for seeding; **never** commit `.env.local` or expose `SUPABASE_SERVICE_ROLE_KEY` in GitHub Pages).
5. Seed the CAD plots, flagship project, and admin user into Supabase:
   ```bash
   node --env-file=.env.local scripts/seed-supabase.mjs
   ```

---

## Deploying to GitHub Pages

1. Push this repository to GitHub (`main` or `master` branch).
2. In your GitHub repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Open **Settings → Secrets and variables → Actions → Variables** (or **Secrets**) and add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Push a commit (or trigger **Deploy to GitHub Pages** in the **Actions** tab). GitHub Actions automatically configures `NEXT_PUBLIC_BASE_PATH` and deploys `out/` to GitHub Pages.

---

## Local Development & Static Build

```bash
npm install
npm run dev       # Local dev server (http://localhost:3000)
npm run build     # Generates static output in ./out/
npm run lint      # ESLint check
```

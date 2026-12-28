# The Memory Edit — 3D Interactive Keepsake Magazine Website & Admin Studio

Built for **The Memory Edit** (`@the.memoryedit.in` — *"Every Memory Deserves a Page"*).

## Tech Stack
- **Next.js (App Router) + React + TypeScript**
- **Three.js** — WebGL 3D floating paper-petal & bokeh studio backdrop with mouse & scroll camera parallax
- **Framer Motion + CSS 3D Spatial Engine** — Interactive 3D page-flipping magazine, 3D coverflow rack, 3D kraft-envelope unboxing, and real-time 3D custom magazine configurator
- **Tailwind CSS** — Editorial blush, archival cream, deep crimson & kraft theme
- **Dual-Mode Persistence** — Works out-of-the-box locally via `data/store.json` and automatically upgrades to **Supabase PostgreSQL** (`supabase/schema.sql`) when `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set

## Running Locally
```bash
npm install
npm run dev
```
- **3D Storefront:** `http://localhost:3000`
- **Admin Studio Panel:** `http://localhost:3000/admin` (default local passcode: `memoryedit`, configurable via `ADMIN_PASSWORD` in `.env.local`)

## What You Can Manage in `/admin`
1. **Magazine Designs:** Add new editions, upload cover photos, customize 3D cover/spine colors, and edit interior 3D flipbook spreads.
2. **Pricing & Service Packages:** Edit package prices (`₹`), strike-through MRPs, page counts, per-spread rates, and finishing add-ons.
3. **Discounts & Sale Banner:** Toggle the top site-wide promo banner and create `%` or flat `₹` discount codes.
4. **Orders & Brand Settings:** Track submitted customer magazine briefs, open Google Drive photo folders, reply via 1-click WhatsApp, and update Instagram/WhatsApp contact details.

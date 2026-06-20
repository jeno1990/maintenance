# FrontlineOps CMMS

Mobile-first maintenance operations PWA. Phase 1 runs on mock data; Phase 2 connects to Supabase.

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) on your phone or browser.

## Features (MVP)

- **Inventory** — barcode scan, +1/-1 stock in 3 taps, audit trail
- **Tasks** — reactive quick-log and preventive PM checklists
- **Notes** — targeted messages, entity-attached notes, shift handovers
- **Knowledge** — paint codes, filter specs, room references
- **Analytics** — weekly usage stats and CSV export
- **AI add item** — photo capture with auto-filled fields (mock in Phase 1)
- **Offline** — IndexedDB action queue with sync on reconnect

## Phase 2: Supabase setup

1. Create a free project at [supabase.com](https://supabase.com)
2. Run [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) in the SQL editor
3. Copy `.env.example` to `.env.local` and add your project URL + anon key
4. Deploy edge functions:
   ```bash
   supabase functions deploy ingest-item-image
   supabase functions deploy sync-offline-batch
   supabase secrets set GEMINI_API_KEY=your-key
   ```
5. Restart the dev server — the app auto-switches from mocks to Supabase

## CI/CD (GitHub Actions)

Every push and pull request to `main` runs **lint** and **build** via [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

Production deploys run automatically via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) after CI passes on `main`. You can also trigger a deploy manually from the Actions tab.

### One-time setup

1. Push this repo to GitHub.
2. Create a Vercel project linked to the repo (or import manually once).
3. Add these **GitHub repository secrets** (`Settings → Secrets and variables → Actions`):

| Secret | Where to find it |
|--------|------------------|
| `VERCEL_TOKEN` | [vercel.com/account/tokens](https://vercel.com/account/tokens) |
| `VERCEL_ORG_ID` | Vercel project → Settings → General |
| `VERCEL_PROJECT_ID` | Vercel project → Settings → General |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional — only when using Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional — only when using Supabase |

4. Merge to `main` — GitHub Actions builds and deploys automatically.

No local `npx vercel` needed for routine deploys.

## Responsive layout

- **Mobile (< 768px):** bottom tab bar, narrow single-column layout, large tap targets
- **Desktop (≥ 768px):** left sidebar navigation, wider content area (up to 1152px), multi-column card grids

## Architecture

- **Frontend:** Next.js 16, Tailwind, shadcn-style components, Serwist PWA
- **Data layer:** Repository interfaces — swap mock ↔ Supabase without UI changes
- **Offline:** Serwist caches app shell; IndexedDB queues mutations

## Install as PWA

On mobile: open the deployed URL → browser menu → "Add to Home Screen"

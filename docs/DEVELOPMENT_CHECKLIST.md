# ApexRank AI — Development Checklist

## Milestone 1: Foundation & Authenticated SaaS Dashboard
- [x] Initialize Next.js 16 (App Router, TypeScript strict, Tailwind CSS, ESLint)
- [x] Install core dependencies (`@supabase/supabase-js`, `@supabase/ssr`, `lucide-react`, `recharts`, `@tanstack/react-table` v8, `@tanstack/react-query`, `react-hook-form`, `zod`)
- [x] Configure `.env.example`, `docs/ARCHITECTURE.md`, and semantic design tokens (light & dark mode)
- [x] Create Supabase PostgreSQL schema & RLS migrations (`supabase/migrations/0001_initial_schema.sql`)
- [x] Implement Supabase SSR/Browser clients, `src/proxy.ts` session handling, and Auth UI (`/login`, `/register`)
- [x] Build authenticated application shell (`AppSidebar`, `AppHeader`, `ProjectSwitcher`, `CommandMenu`, `NotificationCenter`, `CreditBalance`, Theme toggle)
- [x] Build reusable enterprise `DataTable` (TanStack Table) and `StatusBadge` primitives
- [x] Build Dashboard Overview (4 KPI cards with sparklines, secondary metrics, Backlink Growth chart, Indexing Status donut, New vs Lost bar chart, Link Attributes chart, Recent Campaigns, Recent Backlinks, Attention Required, Recent Activity, CSV export)
- [x] Provide isolated demo fixture mode (`https://skyglassiptv-app.com/`, clearly labeled) when Supabase env is not yet connected
- [x] Verify TypeScript (`tsc --noEmit`), ESLint, and production build (`next build`)

## Upcoming Milestones (Planned)
- [x] **Phase 2:** Website Projects CRUD, Backlink Opportunity Database (40 categories, 15 verified starter platforms, server-side pagination, advanced filters, saved favourites, issue reporting, details drawer, CSV import/export)
- [x] **Phase 3:** SSRF-safe URL Validator, Backlink Verification Engine (Cheerio HTML & rel-attribute extraction), Indexability Audit (robots.txt, meta/header noindex, canonical), My Backlinks page (`/monitoring/backlinks`), Bulk Indexability Submission (`/indexing/submit`)
- [x] **Phase 4:** Google Search Console OAuth & URL Inspection API adapter, IndexNow key generation/verification/submission, XML Sitemap Checker, Integrations Hub (`/settings/integrations`), Index Checker (`/indexing/checker`), and Indexing History (`/indexing/history`)
- [x] **Phase 5:** AI Opportunity Scoring (0–100), AI Backlink Builder Wizard (`/builder`), Campaigns (`/campaigns`), Content Library & Versioned Approvals (`/content`), Authorized Publishing Connectors (`/publishing` with AES-256-GCM encrypted credentials & idempotent WordPress REST publishing)
- [x] **Phase 6:** Isolated Playwright Live Browser Assistant (`/browser-assistant`) with user takeover for login/CAPTCHA/OTP & dedicated VPS/Docker worker scaffold (`worker/`)
- [x] **Phase 7:** Immutable Credit Ledger, Subscription Plans (`/settings/billing`, `/settings/subscription`), and Super Admin Control Plane (`/admin`) with editable credit pricing & audit logs
- [x] **Phase 8:** Competitor Analysis adapter (`/monitoring/competitors`), White-Label Agency Reports (`/agency/reports`), Customer API Keys & Public REST API (`/agency/api`, `/api/v1/*`)
- [x] **Phase 9:** Technical SEO Tools Suite (`/tools/technical`, `/api/tools/technical`), TypeScript strict, ESLint, and Production Build verification

# ApexRank AI — System Architecture

## 1. Overview
**ApexRank AI** (by **Apex Codester**) is a multi-tenant commercial SEO & backlink SaaS platform built with Next.js App Router, TypeScript (strict), Tailwind CSS, Supabase PostgreSQL (with Row Level Security), and decoupled Node.js background workers (BullMQ + Redis + Playwright).

## 2. Deployment Topology
- **Web & Standard APIs (Vercel / Node.js):** Next.js App Router handles SSR, authenticated dashboard views, lightweight CRUD route handlers, and customer REST API (`/api/v1/*`).
- **Database, Auth & Storage (Supabase):** PostgreSQL with strict tenant isolation via RLS, Supabase Auth (Email/Password, Google OAuth), and Supabase Storage for reports/assets.
- **Worker Service (Dedicated VPS / Docker):** Independent Node.js workers consuming BullMQ queues backed by Redis for URL validation, HTML/Cheerio parsing, backlink verification, indexability audits, GSC/IndexNow sync, scheduled monitoring, and isolated Playwright browser sessions.

## 3. Core Architectural Principles
1. **Strict Tenant Isolation:** Every customer-owned record is scoped to `workspace_id` and enforced via Postgres RLS + server-side permission checks.
2. **Honest Metrics & Indexing Separation:**
   - Unavailable third-party metrics (DR/DA/traffic) display as `Unknown`, never fabricated.
   - **Source page** (containing the backlink) and **Target page** (customer's site) are tracked separately.
   - `Submitted`, `Accessible`, `Technically Indexable`, `Notified (IndexNow)`, `Crawl Observed`, and `Google Indexing Confirmed` are distinct states.
3. **SSRF & Input Safety:** All URL fetchers block private IP ranges, localhost, and cloud metadata endpoints, validate DNS and redirect chains, and sanitize CSV/Excel exports against formula injection.
4. **Modular Provider Adapters:** AI, SEO data (DataForSEO), publishing (WordPress/Wix/Blogger), email (Resend), and payments sit behind provider interfaces so unconfigured integrations degrade gracefully.
5. **Immutable Credit Ledger:** Credit deductions use atomic reservations with idempotency keys and automatic release/refund on pre-consumption failures.

## 4. Isolated Demo Fixture Mode
Development and evaluation use an isolated demo workspace seeded with `https://skyglassiptv-app.com/` (United Kingdom, Digital streaming and entertainment), clearly marked as demonstration data (`is_demo = true`). Production workspaces start clean with real database queries and proper empty states.

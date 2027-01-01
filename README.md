# ApexRank AI — Commercial SEO & Backlink SaaS Platform

Built by **Apex Codester** with Next.js 16 (App Router, TypeScript strict), Tailwind CSS, Supabase PostgreSQL (RLS), Recharts, TanStack Table/Query, Cheerio, and a decoupled BullMQ/Playwright worker architecture.

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment:**
   Copy `.env.example` to `.env.local` and set your Supabase URL & publishable key (and optional OpenRouter/OpenAI, Google Search Console, DataForSEO, and `SUPABASE_SERVICE_ROLE_KEY`).
3. **Database migrations:**
   Apply migrations in `supabase/migrations/` (`0001` through `0008`) to your Supabase project.
4. **Run development server:**
   ```bash
   npm run dev
   ```
5. **Run unit tests, type check, lint, and production build:**
   ```bash
   node --test tests/core.test.ts
   npx tsc --noEmit
   npm run lint
   npm run build
   ```

## Background Worker (Optional VPS / Docker)
To run Redis + the BullMQ/Playwright worker service:
```bash
docker compose up -d --build
```

## Documentation
- Architecture: `docs/ARCHITECTURE.md`
- Development Checklist: `docs/DEVELOPMENT_CHECKLIST.md`

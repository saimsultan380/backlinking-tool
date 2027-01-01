-- ============================================================================
-- ApexRank AI — Phase 6 & 7: Billing, Credit Pricing, Browser Sessions & Admin
-- ============================================================================

create table if not exists public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  monthly_price_usd numeric(10, 2) not null default 0,
  annual_price_usd numeric(10, 2) not null default 0,
  included_credits bigint not null default 0,
  website_limit int not null default 1,
  team_member_limit int not null default 1,
  monitoring_frequency text not null default 'weekly',
  white_label_enabled boolean not null default false,
  api_access_enabled boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade unique,
  plan_id uuid not null references public.subscription_plans(id) on delete restrict,
  billing_interval text not null default 'monthly' check (billing_interval in ('monthly', 'annual')),
  status text not null default 'active' check (status in ('trialing', 'active', 'past_due', 'canceled')),
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.credit_pricing (
  operation text primary key,
  label text not null,
  credits_cost int not null check (credits_cost >= 0),
  description text,
  updated_at timestamptz not null default now()
);

create table if not exists public.browser_sessions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  target_url text not null,
  platform_name text not null,
  status text not null default 'pending' check (status in ('pending', 'running', 'paused_for_user', 'completed', 'terminated', 'failed')),
  current_step text not null default 'Initialized isolated session',
  published_url text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.subscription_plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.credit_pricing enable row level security;
alter table public.browser_sessions enable row level security;
alter table public.audit_logs enable row level security;

grant select on public.subscription_plans, public.credit_pricing to anon, authenticated;
grant select, insert, update, delete on public.subscriptions, public.browser_sessions to authenticated;
grant select, insert on public.audit_logs to authenticated;

create policy "plans_select_all" on public.subscription_plans
  for select to anon, authenticated using (is_active = true);

create policy "credit_pricing_select_all" on public.credit_pricing
  for select to anon, authenticated using (true);

create policy "subscriptions_member_select" on public.subscriptions
  for select to authenticated using (private.is_workspace_member(workspace_id));

create policy "browser_sessions_member_all" on public.browser_sessions
  for all to authenticated
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));

create policy "audit_logs_superadmin_select" on public.audit_logs
  for select to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.is_super_admin = true
    )
  );

create policy "audit_logs_superadmin_insert" on public.audit_logs
  for insert to authenticated
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.is_super_admin = true
    )
  );

-- Seed default commercial plans
insert into public.subscription_plans (
  slug, name, monthly_price_usd, annual_price_usd, included_credits,
  website_limit, team_member_limit, monitoring_frequency,
  white_label_enabled, api_access_enabled
) values
  ('free', 'Free', 0, 0, 100, 1, 1, 'weekly', false, false),
  ('starter', 'Starter', 9, 90, 300, 3, 1, 'weekly', false, false),
  ('pro', 'Pro', 29, 290, 1500, 15, 3, 'daily', false, true),
  ('agency', 'Agency', 79, 790, 5000, 50, 10, 'daily', true, true)
on conflict (slug) do nothing;

-- Seed configurable credit pricing
insert into public.credit_pricing (operation, label, credits_cost, description) values
  ('url_audit', 'Basic URL & Indexability Audit', 1, 'HTTP, robots.txt, meta robots, canonical check per URL'),
  ('backlink_verify', 'Backlink Verification', 1, 'Live HTML anchor & rel-attribute verification per URL'),
  ('index_evidence', 'Index Evidence Inspection', 2, 'Search Console / visibility evidence check'),
  ('website_audit', 'Advanced Website Audit', 10, 'Multi-page technical SEO crawl'),
  ('ai_short_desc', 'AI Short Description', 2, 'AI-generated business/profile description'),
  ('ai_article', 'AI Article Generation', 10, 'AI-generated long-form contextual article'),
  ('browser_session', 'Browser-Assisted Session', 5, 'Isolated Playwright browser workflow session')
on conflict (operation) do nothing;

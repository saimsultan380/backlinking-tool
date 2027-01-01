-- ============================================================================
-- ApexRank AI — Initial Multi-Tenant PostgreSQL Schema & RLS Foundation
-- ============================================================================

create extension if not exists "pgcrypto";

-- Private schema for internal security helpers (not exposed via PostgREST)
create schema if not exists private;

-- ============================================================================
-- 1. ENUMS
-- ============================================================================
do $$ begin
  create type public.workspace_role as enum (
    'platform_super_admin',
    'platform_support_admin',
    'agency_owner',
    'workspace_admin',
    'seo_manager',
    'team_member',
    'read_only_client'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.campaign_status as enum (
    'draft',
    'active',
    'paused',
    'completed',
    'archived'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.backlink_live_status as enum (
    'pending',
    'submitted',
    'awaiting_approval',
    'published',
    'verified_live',
    'link_missing',
    'anchor_changed',
    'destination_changed',
    'attributes_changed',
    'page_deleted',
    'broken_page',
    'login_required',
    'access_restricted',
    'inconclusive',
    'temporary_failure'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.index_status as enum (
    'queued',
    'validating',
    'accessible',
    'indexability_issue',
    'eligible_for_discovery',
    'notification_submitted',
    'awaiting_inspection',
    'crawl_observed',
    'indexed_confirmed',
    'search_result_observed',
    'not_indexed_confirmed',
    'canonicalized_elsewhere',
    'unknown',
    'failed'
  );
exception when duplicate_object then null; end $$;

-- ============================================================================
-- 2. UTILITY FUNCTIONS & TRIGGERS
-- ============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 3. CORE IDENTITY & MULTI-TENANCY TABLES
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  is_super_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  owner_id uuid not null references public.profiles(id) on delete restrict,
  is_demo boolean not null default false,
  plan_tier text not null default 'free',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_workspaces_owner_id on public.workspaces(owner_id);

create trigger trg_workspaces_updated_at
  before update on public.workspaces
  for each row execute function public.set_updated_at();

create table if not exists public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.workspace_role not null default 'team_member',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

create index if not exists idx_workspace_members_user_id on public.workspace_members(user_id);
create index if not exists idx_workspace_members_workspace_id on public.workspace_members(workspace_id);

create trigger trg_workspace_members_updated_at
  before update on public.workspace_members
  for each row execute function public.set_updated_at();

-- Helper in private schema to avoid RLS recursion and keep public clean
create or replace function private.is_workspace_member(ws_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = ws_id
      and wm.user_id = (select auth.uid())
  );
$$;

create or replace function private.is_workspace_admin(ws_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = ws_id
      and wm.user_id = (select auth.uid())
      and wm.role in ('platform_super_admin', 'agency_owner', 'workspace_admin')
  );
$$;

-- ============================================================================
-- 4. WEBSITE PROJECTS
-- ============================================================================
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  website_url text not null,
  normalized_domain text not null,
  brand_name text,
  industry text,
  target_country text,
  target_language text default 'en',
  description text,
  gsc_connected boolean not null default false,
  last_crawled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, normalized_domain)
);

create index if not exists idx_projects_workspace_id on public.projects(workspace_id);

create trigger trg_projects_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 5. BACKLINK OPPORTUNITY DATABASE (GLOBAL CATALOG)
-- ============================================================================
create table if not exists public.backlink_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.backlink_opportunities (
  id uuid primary key default gen_random_uuid(),
  platform_name text not null,
  platform_domain text not null unique,
  homepage_url text not null,
  submission_url text,
  category_id uuid references public.backlink_categories(id) on delete set null,
  country text,
  language text default 'en',
  domain_rating int check (domain_rating is null or (domain_rating >= 0 and domain_rating <= 100)),
  domain_authority int check (domain_authority is null or (domain_authority >= 0 and domain_authority <= 100)),
  estimated_traffic bigint,
  metric_provider text,
  metric_collected_at timestamptz,
  expected_link_attribute text not null default 'unknown',
  is_free boolean not null default true,
  difficulty text not null default 'medium',
  api_supported boolean not null default false,
  registration_required boolean not null default true,
  availability_status text not null default 'active',
  is_approved boolean not null default true,
  last_validated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_opportunities_category on public.backlink_opportunities(category_id);
create index if not exists idx_opportunities_dr on public.backlink_opportunities(domain_rating);
create index if not exists idx_opportunities_approved on public.backlink_opportunities(is_approved, availability_status);

create trigger trg_backlink_opportunities_updated_at
  before update on public.backlink_opportunities
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 6. CAMPAIGNS & BACKLINKS
-- ============================================================================
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  objective text,
  status public.campaign_status not null default 'draft',
  total_targets int not null default 0,
  completed_targets int not null default 0,
  verified_count int not null default 0,
  pending_count int not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_campaigns_workspace_project on public.campaigns(workspace_id, project_id);

create trigger trg_campaigns_updated_at
  before update on public.campaigns
  for each row execute function public.set_updated_at();

create table if not exists public.backlinks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  campaign_id uuid references public.campaigns(id) on delete set null,
  source_url text not null,
  source_domain text not null,
  target_url text not null,
  anchor_text text,
  link_attribute text not null default 'follow_eligible',
  rel_values text[] not null default '{}',
  live_status public.backlink_live_status not null default 'pending',
  index_status public.index_status not null default 'unknown',
  http_status int,
  domain_rating int check (domain_rating is null or (domain_rating >= 0 and domain_rating <= 100)),
  first_seen_at timestamptz,
  last_seen_at timestamptz,
  last_checked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_backlinks_workspace_project on public.backlinks(workspace_id, project_id);
create index if not exists idx_backlinks_live_status on public.backlinks(workspace_id, live_status);
create index if not exists idx_backlinks_index_status on public.backlinks(workspace_id, index_status);
create index if not exists idx_backlinks_source_domain on public.backlinks(workspace_id, source_domain);

create trigger trg_backlinks_updated_at
  before update on public.backlinks
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 7. INDEXING ENGINE TABLES
-- ============================================================================
create table if not exists public.indexing_batches (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  total_urls int not null default 0,
  processed_urls int not null default 0,
  status text not null default 'queued',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_indexing_batches_workspace on public.indexing_batches(workspace_id, created_at desc);

create table if not exists public.indexing_urls (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  batch_id uuid references public.indexing_batches(id) on delete cascade,
  url text not null,
  domain text not null,
  page_role text not null default 'source' check (page_role in ('source', 'target')),
  ownership_type text not null default 'unknown',
  http_status int,
  technical_indexability text not null default 'unknown',
  submission_status text not null default 'queued',
  crawl_evidence text not null default 'none',
  google_index_status public.index_status not null default 'unknown',
  evidence_source text,
  evidence_timestamp timestamptz,
  last_inspection_at timestamptz,
  next_check_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_indexing_urls_workspace_project on public.indexing_urls(workspace_id, project_id);
create index if not exists idx_indexing_urls_status on public.indexing_urls(workspace_id, google_index_status);

-- ============================================================================
-- 8. CREDITS, NOTIFICATIONS & ACTIVITY LOGS
-- ============================================================================
create table if not exists public.credit_wallets (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  available_credits bigint not null default 0 check (available_credits >= 0),
  reserved_credits bigint not null default 0 check (reserved_credits >= 0),
  monthly_allowance bigint not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.credit_ledger (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  entry_type text not null check (entry_type in ('grant', 'purchase', 'reserve', 'consume', 'release', 'refund', 'expire', 'adjustment')),
  amount bigint not null,
  balance_after bigint not null check (balance_after >= 0),
  operation text not null,
  idempotency_key text not null unique,
  reference_id uuid,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_credit_ledger_workspace on public.credit_ledger(workspace_id, created_at desc);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  severity text not null default 'info' check (severity in ('info', 'success', 'warning', 'error')),
  is_read boolean not null default false,
  action_url text,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_workspace_user on public.notifications(workspace_id, user_id, is_read);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  actor_id uuid references public.profiles(id) on delete set null,
  event_type text not null,
  summary text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_logs_workspace on public.activity_logs(workspace_id, created_at desc);

-- ============================================================================
-- 9. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.projects enable row level security;
alter table public.backlink_categories enable row level security;
alter table public.backlink_opportunities enable row level security;
alter table public.campaigns enable row level security;
alter table public.backlinks enable row level security;
alter table public.indexing_batches enable row level security;
alter table public.indexing_urls enable row level security;
alter table public.credit_wallets enable row level security;
alter table public.credit_ledger enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_logs enable row level security;

-- Profiles: users can view & update their own profile
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Workspaces: members can select; owners/admins can update
create policy "workspaces_select_member" on public.workspaces
  for select to authenticated
  using (private.is_workspace_member(id));

create policy "workspaces_insert_owner" on public.workspaces
  for insert to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "workspaces_update_admin" on public.workspaces
  for update to authenticated
  using (private.is_workspace_admin(id))
  with check (private.is_workspace_admin(id));

-- Workspace Members: members can view fellow members; admins can manage
create policy "workspace_members_select" on public.workspace_members
  for select to authenticated
  using (private.is_workspace_member(workspace_id));

create policy "workspace_members_insert_admin" on public.workspace_members
  for insert to authenticated
  with check (private.is_workspace_admin(workspace_id));

create policy "workspace_members_delete_admin" on public.workspace_members
  for delete to authenticated
  using (private.is_workspace_admin(workspace_id));

-- Global Backlink Catalog: authenticated users can read approved opportunities
create policy "categories_select_authenticated" on public.backlink_categories
  for select to authenticated
  using (true);

create policy "opportunities_select_approved" on public.backlink_opportunities
  for select to authenticated
  using (is_approved = true);

-- Workspace-scoped tables
create policy "projects_member_select" on public.projects
  for select to authenticated using (private.is_workspace_member(workspace_id));
create policy "projects_member_insert" on public.projects
  for insert to authenticated with check (private.is_workspace_member(workspace_id));
create policy "projects_member_update" on public.projects
  for update to authenticated using (private.is_workspace_member(workspace_id)) with check (private.is_workspace_member(workspace_id));
create policy "projects_admin_delete" on public.projects
  for delete to authenticated using (private.is_workspace_admin(workspace_id));

create policy "campaigns_member_all" on public.campaigns
  for all to authenticated
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));

create policy "backlinks_member_all" on public.backlinks
  for all to authenticated
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));

create policy "indexing_batches_member_all" on public.indexing_batches
  for all to authenticated
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));

create policy "indexing_urls_member_all" on public.indexing_urls
  for all to authenticated
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));

create policy "credit_wallets_member_select" on public.credit_wallets
  for select to authenticated
  using (private.is_workspace_member(workspace_id));

create policy "credit_ledger_member_select" on public.credit_ledger
  for select to authenticated
  using (private.is_workspace_member(workspace_id));

create policy "notifications_member_select" on public.notifications
  for select to authenticated
  using (private.is_workspace_member(workspace_id) and (user_id is null or user_id = (select auth.uid())));

create policy "notifications_member_update" on public.notifications
  for update to authenticated
  using (private.is_workspace_member(workspace_id) and (user_id is null or user_id = (select auth.uid())))
  with check (private.is_workspace_member(workspace_id));

create policy "activity_logs_member_select" on public.activity_logs
  for select to authenticated
  using (private.is_workspace_member(workspace_id));

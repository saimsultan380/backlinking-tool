-- ============================================================================
-- ApexRank AI — Phase 5: AI Content, Approvals & Authorized Publishing
-- ============================================================================

create table if not exists public.campaign_opportunities (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  opportunity_id uuid not null references public.backlink_opportunities(id) on delete cascade,
  recommendation_score int check (recommendation_score >= 0 and recommendation_score <= 100),
  status text not null default 'queued',
  created_at timestamptz not null default now(),
  unique (campaign_id, opportunity_id)
);

create table if not exists public.content_documents (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  campaign_id uuid references public.campaigns(id) on delete set null,
  opportunity_id uuid references public.backlink_opportunities(id) on delete set null,
  title text not null,
  content_type text not null default 'article',
  body text not null,
  target_url text not null,
  anchor_text text,
  approval_status text not null default 'pending_review' check (approval_status in ('draft', 'pending_review', 'approved', 'rejected', 'published')),
  version_number int not null default 1,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_content_documents_ws
  on public.content_documents(workspace_id, approval_status);

create trigger trg_content_documents_updated_at
  before update on public.content_documents
  for each row execute function public.set_updated_at();

create table if not exists public.content_versions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  document_id uuid not null references public.content_documents(id) on delete cascade,
  version_number int not null,
  title text not null,
  body text not null,
  edited_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.publishing_accounts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  platform text not null check (platform in ('wordpress', 'wordpress_com', 'wix', 'blogger')),
  display_name text not null,
  site_url text not null,
  username text,
  encrypted_secret text,
  status text not null default 'connected' check (status in ('connected', 'disconnected', 'error')),
  last_validated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.published_posts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  document_id uuid not null references public.content_documents(id) on delete cascade,
  publishing_account_id uuid not null references public.publishing_accounts(id) on delete cascade,
  external_post_id text,
  published_url text,
  idempotency_key text not null unique,
  status text not null default 'published',
  failure_reason text,
  published_at timestamptz not null default now()
);

create table if not exists public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  provider text not null,
  model text not null,
  prompt_tokens int not null default 0,
  completion_tokens int not null default 0,
  estimated_cost_usd numeric(10, 6) not null default 0,
  created_at timestamptz not null default now()
);

alter table public.campaign_opportunities enable row level security;
alter table public.content_documents enable row level security;
alter table public.content_versions enable row level security;
alter table public.publishing_accounts enable row level security;
alter table public.published_posts enable row level security;
alter table public.ai_usage enable row level security;

grant select, insert, update, delete on
  public.campaign_opportunities,
  public.content_documents,
  public.content_versions,
  public.publishing_accounts,
  public.published_posts,
  public.ai_usage
to authenticated;

create policy "campaign_opportunities_member_all" on public.campaign_opportunities
  for all to authenticated
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));

create policy "content_documents_member_all" on public.content_documents
  for all to authenticated
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));

create policy "content_versions_member_all" on public.content_versions
  for all to authenticated
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));

create policy "publishing_accounts_member_all" on public.publishing_accounts
  for all to authenticated
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));

create policy "published_posts_member_all" on public.published_posts
  for all to authenticated
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));

create policy "ai_usage_member_select" on public.ai_usage
  for select to authenticated
  using (private.is_workspace_member(workspace_id));

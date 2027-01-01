-- ============================================================================
-- ApexRank AI — Phase 3: Backlink Verification & Indexability Audit Tables
-- ============================================================================

create table if not exists public.backlink_checks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  backlink_id uuid not null references public.backlinks(id) on delete cascade,
  http_status int,
  live_status public.backlink_live_status not null,
  found_target_url text,
  found_anchor_text text,
  rel_values text[] not null default '{}',
  evidence_snippet text,
  redirect_chain text[] not null default '{}',
  checked_at timestamptz not null default now()
);

create index if not exists idx_backlink_checks_backlink
  on public.backlink_checks(backlink_id, checked_at desc);

create table if not exists public.indexability_checks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  indexing_url_id uuid references public.indexing_urls(id) on delete cascade,
  url text not null,
  http_status int,
  robots_txt_allowed boolean,
  meta_robots text,
  x_robots_tag text,
  canonical_url text,
  is_indexable boolean not null default false,
  technical_status text not null,
  issues text[] not null default '{}',
  redirect_chain text[] not null default '{}',
  checked_at timestamptz not null default now()
);

create index if not exists idx_indexability_checks_ws
  on public.indexability_checks(workspace_id, checked_at desc);

alter table public.backlink_checks enable row level security;
alter table public.indexability_checks enable row level security;

grant select, insert, delete on public.backlink_checks, public.indexability_checks to authenticated;

create policy "backlink_checks_member_all" on public.backlink_checks
  for all to authenticated
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));

create policy "indexability_checks_member_all" on public.indexability_checks
  for all to authenticated
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));

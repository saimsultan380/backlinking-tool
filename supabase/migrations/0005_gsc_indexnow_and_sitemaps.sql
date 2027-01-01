-- ============================================================================
-- ApexRank AI — Phase 4: GSC, IndexNow, Inspections & Submissions
-- ============================================================================

create table if not exists public.search_console_connections (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  connected_email text,
  encrypted_refresh_token text,
  status text not null default 'disconnected' check (status in ('connected', 'disconnected', 'expired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id)
);

create table if not exists public.search_console_properties (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  connection_id uuid not null references public.search_console_connections(id) on delete cascade,
  site_url text not null,
  permission_level text,
  created_at timestamptz not null default now(),
  unique (workspace_id, site_url)
);

create table if not exists public.indexnow_connections (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  host text not null,
  api_key text not null,
  key_location text not null,
  key_verified boolean not null default false,
  last_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id)
);

create table if not exists public.index_submissions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  provider text not null check (provider in ('indexnow', 'sitemap_ping', 'gsc_manual_guide')),
  submitted_urls text[] not null default '{}',
  http_status int,
  status text not null default 'submitted',
  response_summary text,
  submitted_at timestamptz not null default now()
);

create index if not exists idx_index_submissions_ws
  on public.index_submissions(workspace_id, submitted_at desc);

create table if not exists public.index_inspections (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  inspected_url text not null,
  verdict text,
  coverage_state text,
  robots_txt_state text,
  indexing_state text,
  page_fetch_state text,
  google_canonical text,
  user_canonical text,
  last_crawl_time timestamptz,
  inspected_at timestamptz not null default now()
);

alter table public.search_console_connections enable row level security;
alter table public.search_console_properties enable row level security;
alter table public.indexnow_connections enable row level security;
alter table public.index_submissions enable row level security;
alter table public.index_inspections enable row level security;

grant select, insert, update, delete on
  public.search_console_connections,
  public.search_console_properties,
  public.indexnow_connections,
  public.index_submissions,
  public.index_inspections
to authenticated;

create policy "gsc_connections_member_all" on public.search_console_connections
  for all to authenticated
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));

create policy "gsc_properties_member_all" on public.search_console_properties
  for all to authenticated
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));

create policy "indexnow_connections_member_all" on public.indexnow_connections
  for all to authenticated
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));

create policy "index_submissions_member_all" on public.index_submissions
  for all to authenticated
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));

create policy "index_inspections_member_all" on public.index_inspections
  for all to authenticated
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));

-- ============================================================================
-- ApexRank AI — Phase 8 & 9: Customer API Keys & White-Label Agency Reports
-- ============================================================================

create table if not exists public.api_keys (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  key_prefix text not null,
  key_hash text not null unique,
  scopes text[] not null default '{"read","verify"}',
  last_used_at timestamptz,
  revoked_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_api_keys_ws on public.api_keys(workspace_id);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  title text not null,
  agency_name text,
  client_name text,
  date_range text not null default '30d',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.api_keys enable row level security;
alter table public.reports enable row level security;

grant select, insert, update, delete on public.api_keys, public.reports to authenticated;

create policy "api_keys_admin_all" on public.api_keys
  for all to authenticated
  using (private.is_workspace_admin(workspace_id))
  with check (private.is_workspace_admin(workspace_id));

create policy "reports_member_all" on public.reports
  for all to authenticated
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));

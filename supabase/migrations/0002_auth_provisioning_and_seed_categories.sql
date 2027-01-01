-- ============================================================================
-- ApexRank AI — Auth Provisioning Trigger, Grants & Backlink Categories Seed
-- ============================================================================

-- Ensure authenticated role has table privileges (RLS enforces row isolation)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on public.backlink_categories, public.backlink_opportunities to anon;

-- Auto-provision profile, default workspace, membership, and starter credits
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_workspace_id uuid;
  v_display_name text;
  v_slug text;
begin
  v_display_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    split_part(coalesce(new.email, 'user'), '@', 1)
  );
  v_slug := 'ws-' || replace(new.id::text, '-', '');

  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), v_display_name)
  on conflict (id) do nothing;

  insert into public.workspaces (name, slug, owner_id, is_demo, plan_tier)
  values (v_display_name || ' Workspace', v_slug, new.id, false, 'free')
  returning id into v_workspace_id;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (v_workspace_id, new.id, 'agency_owner');

  insert into public.credit_wallets (workspace_id, available_credits, reserved_credits, monthly_allowance)
  values (v_workspace_id, 100, 0, 100);

  insert into public.credit_ledger (
    workspace_id,
    entry_type,
    amount,
    balance_after,
    operation,
    idempotency_key,
    created_by
  )
  values (
    v_workspace_id,
    'grant',
    100,
    100,
    'starter_workspace_grant',
    'signup-' || new.id::text,
    new.id
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Seed the 40 standard backlink categories
insert into public.backlink_categories (name, slug, sort_order) values
  ('Business Directories', 'business-directories', 1),
  ('Local Citations', 'local-citations', 2),
  ('Technology Directories', 'technology-directories', 3),
  ('Startup Directories', 'startup-directories', 4),
  ('SaaS Directories', 'saas-directories', 5),
  ('Web 2.0 Publishing', 'web-2-0-publishing', 6),
  ('Blogging Platforms', 'blogging-platforms', 7),
  ('Guest Posting', 'guest-posting', 8),
  ('Editorial Contributions', 'editorial-contributions', 9),
  ('Resource Pages', 'resource-pages', 10),
  ('Professional Profiles', 'professional-profiles', 11),
  ('Social Profiles', 'social-profiles', 12),
  ('Social Bookmarking', 'social-bookmarking', 13),
  ('Community Forums', 'community-forums', 14),
  ('Q&A Communities', 'qa-communities', 15),
  ('Document Sharing', 'document-sharing', 16),
  ('Presentation Sharing', 'presentation-sharing', 17),
  ('Image Sharing', 'image-sharing', 18),
  ('Video Platforms', 'video-platforms', 19),
  ('Podcast Directories', 'podcast-directories', 20),
  ('Portfolio Websites', 'portfolio-websites', 21),
  ('Developer Communities', 'developer-communities', 22),
  ('Product Launch Platforms', 'product-launch-platforms', 23),
  ('Review Platforms', 'review-platforms', 24),
  ('Industry Associations', 'industry-associations', 25),
  ('Educational Resources', 'educational-resources', 26),
  ('Government Resource Directories', 'government-resource-directories', 27),
  ('Press Release Platforms', 'press-release-platforms', 28),
  ('News Publications', 'news-publications', 29),
  ('Broken Link Outreach', 'broken-link-outreach', 30),
  ('Unlinked Brand Mentions', 'unlinked-brand-mentions', 31),
  ('Partner Directories', 'partner-directories', 32),
  ('Supplier Directories', 'supplier-directories', 33),
  ('Case Study Opportunities', 'case-study-opportunities', 34),
  ('Infographic Submissions', 'infographic-submissions', 35),
  ('Open-Source Project Listings', 'open-source-project-listings', 36),
  ('Events and Conferences', 'events-and-conferences', 37),
  ('Research Publications', 'research-publications', 38),
  ('Expert Contributions', 'expert-contributions', 39),
  ('Niche-Specific Communities', 'niche-specific-communities', 40)
on conflict (slug) do nothing;

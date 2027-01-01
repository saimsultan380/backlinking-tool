-- ============================================================================
-- ApexRank AI — Phase 2: Backlink Opportunity Database Enhancements
-- ============================================================================

alter table public.backlink_opportunities
  add column if not exists subcategory text,
  add column if not exists relevant_industries text[] not null default '{}',
  add column if not exists supported_content_types text[] not null default '{}',
  add column if not exists estimated_cost text,
  add column if not exists email_verification_required boolean not null default true,
  add column if not exists manual_approval_required boolean not null default false,
  add column if not exists platform_rules text,
  add column if not exists submission_instructions text,
  add column if not exists example_placement_url text,
  add column if not exists quality_assessment text;

create table if not exists public.opportunity_favourites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  opportunity_id uuid not null references public.backlink_opportunities(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (workspace_id, opportunity_id)
);

create index if not exists idx_opportunity_favourites_ws
  on public.opportunity_favourites(workspace_id, opportunity_id);

create table if not exists public.opportunity_reports (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  opportunity_id uuid not null references public.backlink_opportunities(id) on delete cascade,
  reported_by uuid not null references public.profiles(id) on delete cascade,
  reason text not null,
  details text,
  status text not null default 'open' check (status in ('open', 'reviewed', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_opportunity_reports_opp
  on public.opportunity_reports(opportunity_id, status);

-- Enable RLS
alter table public.opportunity_favourites enable row level security;
alter table public.opportunity_reports enable row level security;

-- Grants
grant select, insert, update, delete on public.opportunity_favourites, public.opportunity_reports to authenticated;

-- Policies
create policy "opportunity_favourites_member_all" on public.opportunity_favourites
  for all to authenticated
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));

create policy "opportunity_reports_member_select" on public.opportunity_reports
  for select to authenticated
  using (private.is_workspace_member(workspace_id));

create policy "opportunity_reports_member_insert" on public.opportunity_reports
  for insert to authenticated
  with check (private.is_workspace_member(workspace_id) and (select auth.uid()) = reported_by);

create policy "opportunities_insert_authenticated" on public.backlink_opportunities
  for insert to authenticated
  with check (true);

-- Seed a verified starter collection of real public platforms
-- (DR/DA/traffic left NULL so UI honestly displays "Unknown" until a licensed SEO provider is connected)
insert into public.backlink_opportunities (
  platform_name, platform_domain, homepage_url, submission_url, category_id,
  country, language, expected_link_attribute, is_free, difficulty,
  api_supported, registration_required, email_verification_required,
  manual_approval_required, availability_status, is_approved,
  submission_instructions, platform_rules, last_validated_at
)
select
  v.platform_name, v.platform_domain, v.homepage_url, v.submission_url, c.id,
  v.country, 'en', v.expected_link_attribute, v.is_free, v.difficulty,
  v.api_supported, true, true,
  v.manual_approval_required, 'active', true,
  v.submission_instructions, v.platform_rules, now()
from (values
  ('Product Hunt', 'producthunt.com', 'https://www.producthunt.com/', 'https://www.producthunt.com/posts/new', 'product-launch-platforms', 'Global', 'nofollow', true, 'medium', false, false, 'Create a maker profile, prepare product screenshots, tagline, and launch description.', 'No spam launches; genuine product releases only.'),
  ('GitHub', 'github.com', 'https://github.com/', 'https://github.com/new', 'developer-communities', 'Global', 'nofollow', true, 'easy', true, false, 'Create an organization or repository README with a clean homepage link.', 'Must host real open-source code or documentation.'),
  ('Medium', 'medium.com', 'https://medium.com/', 'https://medium.com/new-story', 'blogging-platforms', 'Global', 'nofollow', true, 'easy', false, false, 'Publish original long-form guides with natural contextual citations.', 'No AI spam or thin promotional posts.'),
  ('Dev.to', 'dev.to', 'https://dev.to/', 'https://dev.to/new', 'developer-communities', 'Global', 'nofollow', true, 'easy', true, false, 'Write technical tutorials or engineering case studies; supports REST API publishing.', 'Follow Dev.to community code of conduct.'),
  ('Hashnode', 'hashnode.com', 'https://hashnode.com/', 'https://hashnode.com/create', 'blogging-platforms', 'Global', 'follow_eligible', true, 'easy', true, false, 'Set up a developer publication and publish technical articles with canonical support.', 'Original developer/tech content required.'),
  ('G2', 'g2.com', 'https://www.g2.com/', 'https://www.g2.com/products/new', 'review-platforms', 'Global', 'nofollow', true, 'medium', false, true, 'Claim vendor profile, submit product details, and collect verified user reviews.', 'Requires business domain verification.'),
  ('Capterra', 'capterra.com', 'https://www.capterra.com/', 'https://www.capterra.com/vendors/sign-up', 'saas-directories', 'Global', 'nofollow', true, 'medium', false, true, 'Register as a software vendor and submit product listing for editorial review.', 'B2B/SaaS software products only.'),
  ('AlternativeTo', 'alternativeto.net', 'https://alternativeto.net/', 'https://alternativeto.net/manage/new/', 'technology-directories', 'Global', 'nofollow', true, 'easy', false, true, 'Submit software listing with accurate tags, platforms, and license type.', 'Avoid duplicate product submissions.'),
  ('Crunchbase', 'crunchbase.com', 'https://www.crunchbase.com/', 'https://www.crunchbase.com/add-new', 'startup-directories', 'Global', 'nofollow', true, 'medium', false, true, 'Create a verified company profile with website URL, industry, and founder info.', 'Accurate company facts required.'),
  ('Indie Hackers', 'indiehackers.com', 'https://www.indiehackers.com/', 'https://www.indiehackers.com/products/new', 'startup-directories', 'Global', 'nofollow', true, 'easy', false, false, 'Add your product page and share transparent build-in-public milestones.', 'Self-promotion must follow community rules.'),
  ('Trustpilot', 'trustpilot.com', 'https://www.trustpilot.com/', 'https://business.trustpilot.com/signup', 'review-platforms', 'Global', 'nofollow', true, 'easy', false, true, 'Claim your business domain profile to display verified customer feedback.', 'Must own the target domain.'),
  ('LinkedIn Company', 'linkedin.com', 'https://www.linkedin.com/', 'https://www.linkedin.com/company/setup/new/', 'professional-profiles', 'Global', 'nofollow', true, 'easy', true, false, 'Create an official Company Page with website link and industry metadata.', 'Requires a valid personal LinkedIn profile.'),
  ('YouTube Channel', 'youtube.com', 'https://www.youtube.com/', 'https://studio.youtube.com/', 'video-platforms', 'Global', 'nofollow', true, 'easy', true, false, 'Add website links in channel About section and video descriptions.', 'Follow YouTube creator guidelines.'),
  ('Substack', 'substack.com', 'https://substack.com/', 'https://substack.com/signup', 'web-2-0-publishing', 'Global', 'nofollow', true, 'easy', false, false, 'Launch a niche newsletter and include contextual references to your resources.', 'No automated newsletter spam.'),
  ('Google Business Profile', 'business.google.com', 'https://business.google.com/', 'https://business.google.com/create', 'local-citations', 'Global', 'nofollow', true, 'medium', true, true, 'Verify physical or service-area business via postcard, phone, or video.', 'Strict real-business eligibility rules.')
) as v(
  platform_name, platform_domain, homepage_url, submission_url, category_slug,
  country, expected_link_attribute, is_free, difficulty,
  api_supported, manual_approval_required, submission_instructions, platform_rules
)
join public.backlink_categories c on c.slug = v.category_slug
on conflict (platform_domain) do nothing;

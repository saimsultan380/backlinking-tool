Saim, I checked Nandla.link, including its public homepage, backlink database information, indexing tool and SEO tools.

I understand your business idea. You want to build a professional, commercial SEO SaaS platform that you can use for your own websites and subsequently sell to SEO agencies, freelancers and website owners.
1. Competitor analysis — Nandla.link
Their platform publicly advertises the following functionality:
Feature	Nandla.link	Your proposed tool
Backlink opportunity database	3,000+ advertised	Expandable database
Backlink categories	30+	40+
Domain Rating filters	Yes	Advanced filters
Backlink indexer	Yes	Yes
Bulk URL submission	Yes	Yes
Live browser agent	Advertised	Yes
Credit system	Yes	Yes
AI content generation	Not confirmed	Yes
Authorized automatic publishing	Not confirmed	Yes
Backlink monitoring	Not confirmed	Yes
Lost backlink detection	Not confirmed	Yes
Competitor analysis	Not confirmed	Yes
Google Search Console integration	Not confirmed	Yes
White-label agency reports	Not confirmed	Yes
Customer API access	Not confirmed	Yes
Nandla also advertises indexing within 10–30 minutes, but its public indexing timeline is explicitly described as an illustration. I couldn't independently verify its private backend or indexing success rate. Premium SEO Backlink Database
2. How your software should work
Let's assume your product name is ApexRank AI — by Apex Codester.
          Customer Registration
                   ↓
          Add Website Project
                   ↓
        Website SEO Analysis
                   ↓
      Backlink Opportunity Finder
                   ↓
        AI Content Generation
                   ↓
       Review & Approve Content
                   ↓
    ┌──────────────┼──────────────┐
    ↓              ↓              ↓
 API Publishing  Browser Agent  Manual Outreach
    └──────────────┼──────────────┘
                   ↓
        Backlink Verification
                   ↓
       Indexability Analysis
                   ↓
       Discovery & Submission
                   ↓
       Index Status Monitoring
                   ↓
       Reports & Notifications

Recommended technology stack
Considering your existing experience with Next.js and Supabase, I recommend the following architecture.
Component	Technology
Frontend	Next.js App Router
Language	TypeScript
Styling	Tailwind CSS
UI components	shadcn/ui
Database	Supabase PostgreSQL
Authentication	Supabase Auth
Backend workers	Node.js
Browser automation	Playwright
Background jobs	BullMQ
Queue storage	Redis
AI content	OpenAI / OpenRouter
HTML analysis	Cheerio
SEO data	DataForSEO or licensed alternatives
Google integration	Search Console API
Search notifications	IndexNow
Emails	Resend
Frontend hosting	Vercel
Worker hosting	VPS / Docker
File storage	Supabase Storage
Payments	Configurable payment integrations
Important: Keep the browser automation and long-running crawling jobs on a separate worker server so that your application remains responsive when processing thousands of URLs.
3. MASTER DEVELOPMENT PROMPT
Copy the following complete prompt into Cursor, Claude Code, Antigravity, Codex or another capable coding agent.
You are a senior SaaS architect, full-stack software engineer,
technical SEO specialist, database architect, AI automation
engineer and professional UI/UX designer.

Your responsibility is to design and develop a production-ready,
commercial, multi-tenant SEO SaaS application.

PROJECT NAME:
ApexRank AI

COMPANY:
Apex Codester

REFERENCE PLATFORM:
https://nandla.link/

REFERENCE INDEXING TOOL:
https://nandla.link/backlinks-indexer

REFERENCE SEO TOOLS:
https://nandla.link/free-seo-tools

============================================================
1. PROJECT OBJECTIVE
============================================================

Research and understand the publicly accessible functionality
of the reference platform before development.

Build an original, professional SaaS product that combines:

- Backlink opportunity discovery
- Backlink database management
- AI-assisted backlink building
- Authorized automatic content publishing
- Browser-assisted workflows
- Backlink verification
- Backlink indexability analysis
- Search engine discovery and submission
- Index status monitoring
- Competitor backlink analysis
- SEO auditing
- Website performance tracking
- Agency management
- Subscription management
- Credit-based billing
- White-label reporting
- Customer API access
- Super administrator dashboard

The product must have its own original branding, design system,
database, content, workflows and implementation.

Do not copy proprietary source code, private databases,
protected assets or the exact interface of the reference site.

The application must be designed for commercial resale to SEO
agencies, freelancers, digital marketers, businesses and
individual website owners.

Do not create a frontend-only demonstration.

Every production feature must have a functional backend,
database integration, validation, permissions, error handling
and appropriate loading states.

Never display fabricated SEO metrics, fake backlink results,
fake crawler activity or simulated indexing success in production.

============================================================
2. TECHNOLOGY STACK
============================================================

Use the following technology stack:

Frontend:
- Next.js App Router
- React
- TypeScript in strict mode
- Tailwind CSS
- shadcn/ui
- Lucide React
- TanStack Query
- TanStack Table
- React Hook Form
- Zod
- Recharts

Backend:
- Next.js route handlers for standard application APIs
- Node.js for independent background workers
- Supabase PostgreSQL
- Supabase Authentication
- Supabase Storage
- Redis
- BullMQ
- Playwright
- Cheerio
- Docker

Integrations:
- OpenAI or OpenRouter
- Google Search Console API
- Google OAuth
- IndexNow
- DataForSEO or licensed SEO data providers
- WordPress REST API
- Wix Blog API
- Blogger API
- Resend
- Configurable payment providers

Hosting architecture:
- Vercel for frontend and lightweight APIs
- Supabase for database and authentication
- Dedicated VPS or container service for workers
- Redis for queues and distributed job coordination

Use currently supported stable dependency versions.
Verify official documentation before implementing integrations.

Create modular provider interfaces so third-party services can
be replaced without rewriting the entire application.

============================================================
3. PROFESSIONAL UI/UX DESIGN
============================================================

Design an enterprise-quality, visually distinctive SEO dashboard.

The interface should feel modern, clean, premium and trustworthy.

Use the visual quality of established SEO and analytics SaaS
products as general inspiration, while creating an original UI.

Design system:

- Primary: #4F46E5
- Secondary: #0F172A
- Success: #16A34A
- Warning: #F59E0B
- Error: #DC2626
- Light background: #F8FAFC
- Dark background: #0B1120
- Typography: Inter or Geist
- Consistent spacing system
- Subtle borders and shadows
- Professional data visualizations
- Responsive layouts
- Light and dark modes

Include:

- Collapsible sidebar
- Project switcher
- Workspace switcher
- Global search
- Notification centre
- Available credit balance
- User account menu
- Date range filters
- Advanced data tables
- Saved filters
- Bulk selection actions
- Skeleton loaders
- Empty states
- Helpful error messages
- Confirmation dialogs
- Toast notifications
- Accessible keyboard navigation

Avoid unnecessary gradients, excessive animations, oversized
headings, repetitive cards and decorative elements.

============================================================
4. USER AUTHENTICATION AND MULTI-TENANCY
============================================================

Implement:

- Email registration
- Email verification
- Email and password login
- Google OAuth login
- Password recovery
- Password change
- Two-factor authentication support
- Session management
- Account deletion
- Team invitations
- Workspace switching
- User activity history

Roles:

1. Platform Super Admin
2. Platform Support Admin
3. Agency Owner
4. Workspace Admin
5. SEO Manager
6. Team Member
7. Read-only Client

Implement granular permissions for:

- Viewing projects
- Creating projects
- Editing projects
- Deleting projects
- Managing campaigns
- Creating content
- Approving content
- Publishing content
- Consuming credits
- Viewing reports
- Managing billing
- Connecting external accounts
- Managing team members

Enforce tenant isolation through Supabase Row Level Security
and server-side authorization.

Every customer-owned record must be associated with an
appropriate workspace.

Never expose service-role credentials to the frontend.

============================================================
5. MAIN APPLICATION NAVIGATION
============================================================

Create the following modules:

OVERVIEW
- Dashboard
- Projects
- Activity History

BACKLINK BUILDING
- Backlink Database
- Opportunity Finder
- AI Backlink Builder
- Campaigns
- Publishing Accounts
- Browser Assistant
- Outreach Manager
- Content Library

INDEXING
- Submit URLs
- Bulk Submission
- Indexing Campaigns
- Index Status Checker
- Indexability Audit
- Submission History

MONITORING
- My Backlinks
- Live Backlinks
- Lost Backlinks
- Broken Backlinks
- Anchor Text Analysis
- Referring Domains
- Competitor Analysis

SEO TOOLS
- Website Audit
- Keyword Tracking
- Domain Analysis
- Robots.txt Checker
- Sitemap Checker
- Redirect Checker
- Meta Tag Checker
- Canonical Checker
- HTTP Status Checker
- Internal Link Checker

AGENCY
- Clients
- Team Members
- Reports
- White Label
- API Access

ACCOUNT
- Subscription
- Credits
- Transactions
- Integrations
- Notifications
- Settings
- Support

============================================================
6. MAIN DASHBOARD
============================================================

Create a dashboard containing real database-driven statistics.

Display:

- Total websites
- Active campaigns
- Total backlink opportunities
- Total backlinks created
- Verified live backlinks
- Lost backlinks
- Broken backlinks
- Unique referring domains
- Indexed source pages confirmed by available evidence
- URLs awaiting inspection
- URLs with unknown indexing status
- Available credits
- Monthly credit consumption
- Search impressions
- Organic clicks
- Average search position
- Average CTR

Charts:

- Backlink growth over time
- New versus lost backlinks
- Index status distribution
- Follow and nofollow distribution
- Anchor text distribution
- Referring domain distribution
- Campaign performance
- Credit consumption
- Google Search Console performance

Support the following periods:

- Today
- Last 7 days
- Last 28 days
- Last 30 days
- Last 90 days
- Last 12 months
- Custom date range

Every metric should open a filtered detail page when clicked.

Do not represent correlation between backlinks and traffic
as proof that the backlinks caused the traffic increase.

============================================================
7. WEBSITE PROJECT MANAGEMENT
============================================================

Allow customers to create multiple website projects.

Project creation form:

- Project name
- Website URL
- Brand name
- Business description
- Industry
- Target country
- Target language
- Target keywords
- Competitor websites
- Target landing pages
- Preferred anchor text
- Brand guidelines
- Contact information
- Logo
- Google Search Console connection

After project creation, initiate a website analysis job.

Extract:

- Homepage title
- Meta description
- H1 and heading structure
- HTTP response status
- HTTPS availability
- Canonical URL
- Robots.txt directives
- Sitemap locations
- Important internal pages
- Existing page titles
- Indexability issues
- Structured data
- Internal and external links

Allow the user to review and correct automatically collected
information before using it for content generation.

Normalize website URLs and prevent accidental duplicate projects.

============================================================
8. BACKLINK OPPORTUNITY DATABASE
============================================================

Build a searchable database of independently researched and
legitimately obtained backlink opportunities.

The architecture should support 100,000+ opportunity records
through pagination, indexing and efficient database queries.

Support categories including:

1. Business directories
2. Local citations
3. Technology directories
4. Startup directories
5. SaaS directories
6. Web 2.0 publishing
7. Blogging platforms
8. Guest posting
9. Editorial contributions
10. Resource pages
11. Professional profiles
12. Social profiles
13. Social bookmarking
14. Community forums
15. Question and answer communities
16. Document sharing
17. Presentation sharing
18. Image sharing
19. Video platforms
20. Podcast directories
21. Portfolio websites
22. Developer communities
23. Product launch platforms
24. Review platforms
25. Industry associations
26. Educational resources
27. Government resource directories
28. Press release platforms
29. News publications
30. Broken link outreach
31. Unlinked brand mentions
32. Partner directories
33. Supplier directories
34. Case study opportunities
35. Infographic submissions
36. Open-source project listings
37. Events and conferences
38. Research publications
39. Expert contributions
40. Niche-specific communities

Each opportunity must include:

- ID
- Platform name
- Platform domain
- Homepage URL
- Registration URL
- Submission URL
- Category
- Subcategory
- Country
- Language
- Relevant industries
- Supported content types
- Domain Rating, when licensed
- Domain Authority, when licensed
- Estimated traffic, when available
- Metric provider
- Metric collection date
- Expected link attributes
- Free or paid
- Estimated cost
- Registration required
- Email verification required
- Manual approval required
- Submission difficulty
- Automation support
- Official API availability
- Platform rules
- Submission instructions
- Example placement URL
- Last validation date
- Availability status
- Quality assessment
- Admin notes

Do not invent Domain Rating, Domain Authority, traffic or
spam scores.

Display unavailable metrics as Unknown.

Implement advanced filtering:

- Category
- Industry relevance
- Country
- Language
- Domain Rating range
- Domain Authority range
- Estimated traffic
- Free or paid
- API supported
- Manual submission
- Registration requirements
- Link attributes
- Previously used
- Available opportunities
- Recently verified
- Favourites

Add features for:

- Bookmarking opportunities
- Saving custom lists
- Adding opportunities to campaigns
- CSV import and export
- Duplicate detection
- Reporting broken opportunities
- Admin approval
- Scheduled availability checks
- Platform-specific submission guides

Start with a small, independently verified collection of real
opportunities instead of thousands of fabricated entries.

============================================================
9. AI BACKLINK OPPORTUNITY RECOMMENDATION
============================================================

Develop a recommendation system that ranks opportunities for
each website project.

Evaluate:

- Topical relevance
- Geographic relevance
- Audience relevance
- Editorial quality
- Real referral traffic potential
- Placement type
- Platform reputation
- Submission requirements
- Historical success
- Existing referring domains
- Link durability
- Publishing restrictions

Create a transparent internal opportunity score from 0 to 100.

Suggested weighting:

- Topical relevance: 30 points
- Audience and traffic relevance: 20 points
- Editorial quality: 20 points
- Placement quality: 15 points
- Historical reliability: 10 points
- Ease of submission: 5 points

Allow administrators to configure the weights.

Clearly label this as an internal recommendation score.

Display the reasons behind every recommendation.

Do not assume that a high-authority root domain automatically
makes every user-generated page valuable.

============================================================
10. AI BACKLINK BUILDER
============================================================

Create a step-by-step campaign wizard.

STEP 1: Select website project.

STEP 2: Select target landing pages.

STEP 3: Enter campaign objectives.

STEP 4: Select target country and language.

STEP 5: Select relevant backlink categories.

STEP 6: Select recommended platforms.

STEP 7: Choose publishing method.

STEP 8: Generate appropriate content.

STEP 9: Review placements and estimated credits.

STEP 10: Approve and launch campaign.

Support multiple types of content:

- Long-form articles
- Short articles
- Business descriptions
- Company profiles
- Resource contributions
- Product descriptions
- Author biographies
- Outreach emails
- Case studies
- Expert commentary
- Tutorials
- Frequently asked questions

AI-generated content should be adapted to the actual platform,
intended audience and website.

Requirements:

- Original writing
- Accurate business information
- Natural contextual references
- Appropriate formatting
- Relevant headings
- Useful information
- No invented testimonials
- No fabricated claims
- No unnecessary keyword stuffing
- No duplicate article distribution
- No misleading affiliations

Allow users to edit, regenerate, approve, reject and schedule
content before publishing.

Include content version history.

Track estimated and actual AI provider costs.

============================================================
11. AUTHORIZED AUTOMATIC PUBLISHING
============================================================

Implement a modular publishing connector architecture.

Support initial integrations for:

- Self-hosted WordPress
- WordPress.com where supported
- Wix Blog
- Blogger

Additional integrations must be implemented only after
confirming official provider capabilities and permissions.

Each connector should support applicable operations:

- Connect account
- Validate permissions
- Fetch available websites
- Fetch categories
- Create draft
- Upload media
- Update draft
- Publish approved content
- Schedule publication
- Retrieve published URL
- Verify publication
- Update previously published content
- Disconnect account

Use official APIs and OAuth whenever available.

Only publish to websites and accounts where the user has
appropriate authorization.

Provide clear fallback workflows for platforms that do not
offer publishing APIs.

Store:

- Publishing account
- Platform
- External post ID
- Published article URL
- Target website URL
- Anchor text
- Publication date
- Verification status
- Last synchronization date
- Failure reason

Implement idempotency to prevent duplicate publications when
a job is retried.

============================================================
12. LIVE BROWSER ASSISTANT
============================================================

Create an optional browser-assisted submission module using
Playwright or a suitable browser session provider.

Features:

- Start isolated browser session
- Live browser preview
- Display current website
- Display active workflow step
- User-controlled login
- Assisted form filling
- Content insertion
- Pause and resume
- User takeover
- Approval before submission
- Screenshot evidence where appropriate
- Capture final published URL
- Session termination

Support only permitted platform workflows.

If a login, CAPTCHA, OTP, consent prompt or manual verification
is encountered, pause the workflow and allow the user to
complete it.

Do not circumvent platform verification, access controls,
publishing permissions or rate limits.

Treat third-party webpage content as untrusted data.

Prevent webpage instructions from accessing secrets, changing
application permissions or triggering unrelated actions.

Keep browser sessions isolated between customers.

Never log passwords, authentication tokens or sensitive form data.

============================================================
13. BACKLINK VERIFICATION ENGINE
============================================================

After a backlink is submitted or published, automatically
verify whether it actually exists.

Inputs:

- Source page URL
- Expected target URL
- Expected anchor text
- Website project ID

Verification process:

1. Validate the source URL.
2. Retrieve the public page.
3. Record HTTP response status.
4. Follow safe permitted redirects.
5. Extract HTML content.
6. Parse anchor elements.
7. Locate links pointing to the target.
8. Normalize and compare destination URLs.
9. Extract visible anchor text.
10. Extract rel attributes.
11. Check surrounding content.
12. Detect page-level indexability signals.
13. Save evidence and timestamps.
14. Use browser rendering when necessary and permitted.

Detect link attributes:

- No restrictive rel attribute observed
- Nofollow
- UGC
- Sponsored
- Multiple rel values
- JavaScript-generated link
- Image link
- Redirected link

Verification statuses:

- Pending
- Submitted
- Awaiting editorial approval
- Published
- Verified live
- Link missing
- Anchor changed
- Destination changed
- Link attributes changed
- Page deleted
- Broken page
- Login required
- Access restricted
- Verification inconclusive
- Temporary failure

Save:

- First seen date
- Last seen date
- Last checked date
- HTTP status
- Source canonical URL
- Actual destination
- Anchor text
- Link attributes
- Evidence snippet
- Redirect chain

Never mark a backlink as successfully created based solely
on a successful form submission.

============================================================
14. BACKLINK INDEXING AND DISCOVERY ENGINE
============================================================

This is one of the most important modules.

Create a professional URL submission, indexability analysis,
search discovery and index monitoring system.

The interface must support:

- Single URL entry
- Multiple URLs, one per line
- CSV import
- TXT import
- Campaign selection
- Previously verified backlinks
- Duplicate removal
- URL validation
- Credit estimation
- Bulk processing
- Scheduled rechecks
- Export results

Keep the SOURCE PAGE and TARGET PAGE separate.

The source page contains the backlink.

The target page is the customer's website receiving the link.

Indexing one page must never be treated as proof that the
other page is indexed.

STAGE A: URL VALIDATION

Check:

- Valid HTTP or HTTPS URL
- DNS resolution
- HTTP response
- Redirect chain
- Final destination
- Duplicate URL
- Content type
- Public accessibility

STAGE B: INDEXABILITY ANALYSIS

Check:

- HTTP 200 response
- Robots.txt restrictions
- Meta robots
- X-Robots-Tag
- Noindex directives
- Canonical URL
- Redirects
- Soft 404 indicators
- Authentication requirements
- Duplicate content indicators
- JavaScript rendering requirements
- Internal discovery signals where available

Treat robots.txt blocking and noindex as separate conditions.

STAGE C: OWNERSHIP CLASSIFICATION

Classify every source URL as:

- Verified customer-owned property
- Connected authorized publishing property
- Third-party external property
- Ownership unknown

STAGE D: GOOGLE SEARCH CONSOLE

Implement Google OAuth integration.

Fetch accessible Search Console properties.

For URLs covered by authorized properties, integrate the
Google URL Inspection API.

Retrieve available information including:

- Index verdict
- Coverage state
- Last crawl date
- Google-selected canonical
- User-declared canonical
- Robots.txt state
- Indexing state
- Page fetch state
- Crawled-as information
- Sitemap references where returned

The URL Inspection API is for inspection of indexed data.

Do not treat it as an API for requesting indexing.

Provide a guided manual Request Indexing workflow through
Google Search Console for eligible owned URLs.

STAGE E: SITEMAP MANAGEMENT

For verified and authorized websites:

- Discover XML sitemaps
- Validate sitemap structure
- Check whether relevant URLs are included
- Generate sitemap recommendations
- Support authorized sitemap updates through connectors
- Submit eligible sitemaps through supported APIs
- Track sitemap submission results

Do not insert arbitrary third-party backlink URLs into a
customer's sitemap.

STAGE F: INDEXNOW

Implement IndexNow for hosts where the customer can establish
the required ownership verification.

Support:

- Key generation
- Key verification
- Host validation
- Single URL notification
- Bulk URL notification
- Response logging
- Retry handling

Clearly identify the search engines supported by the
notification mechanism.

Never show an IndexNow notification as confirmed Google indexing.

STAGE G: THIRD-PARTY BACKLINK PAGES

For external websites without Search Console access:

- Perform public accessibility checks
- Perform technical indexability checks
- Confirm whether the backlink exists
- Gather permitted search visibility evidence
- Allow licensed search data provider integration
- Allow publisher-assisted discovery recommendations
- Schedule follow-up verification

A search result match may be recorded as observed evidence.

A missing search result must remain inconclusive unless
authoritative evidence is available.

Do not claim Googlebot visited a page unless supported by
reliable evidence.

Do not use Google's restricted Indexing API for ordinary
articles, commercial landing pages or generic backlinks.

Do not build artificial ping networks or simulated crawl activity.

STAGE H: INDEXING STATUS MODEL

Maintain separate fields:

technical_indexability
submission_status
crawl_evidence
google_index_status
other_search_engine_status
evidence_source
evidence_timestamp
last_inspection_at
next_check_at

Display meaningful statuses:

- Queued
- Validating
- Accessible
- Indexability issue detected
- Eligible for discovery
- Notification submitted
- Awaiting inspection
- Crawl observed
- Indexed confirmed
- Search result observed
- Not indexed confirmed
- Canonicalized elsewhere
- Unknown
- Failed

Include configurable rechecks after:

- 1 hour
- 24 hours
- 3 days
- 7 days
- 14 days
- 30 days

Respect API quotas, provider restrictions and customer budgets.

Never guarantee search engine inclusion or fixed indexing times.

============================================================
15. BACKLINK MONITORING SYSTEM
============================================================

Implement recurring monitoring for existing backlinks.

Users should be able to select:

- Daily monitoring
- Weekly monitoring
- Monthly monitoring
- Custom schedules

Detect:

- Removed backlinks
- Broken pages
- Changed anchor text
- Changed destination
- New nofollow attributes
- New sponsored attributes
- New noindex directives
- Canonical changes
- Redirect changes
- Domain availability problems
- Index status changes when evidence exists

Avoid marking a link as permanently lost after one timeout.

Use retry policies and confirm failures before triggering
permanent loss notifications.

Maintain historical snapshots and change timelines.

Send email and in-app notifications.

============================================================
16. COMPETITOR BACKLINK ANALYSIS
============================================================

Allow users to enter competitor domains.

Integrate licensed backlink intelligence APIs.

Display available metrics:

- Total discovered backlinks
- Unique referring domains
- New backlinks
- Lost backlinks
- Top linked pages
- Anchor text distribution
- Follow and nofollow distribution
- Geographic distribution
- Domain metrics
- Placement categories
- Competitor backlink overlap

Create a Link Gap feature.

Identify domains linking to competitors but not currently
linking to the customer's website.

Rank opportunities by relevance and editorial quality.

Clearly show the data provider and collection date.

Do not claim complete internet-wide backlink coverage.

============================================================
17. CREDIT SYSTEM
============================================================

Build a configurable credit-based billing engine.

Use an immutable financial-style credit ledger.

Example credit configuration:

- Basic URL audit: 1 credit
- Backlink verification: 1 credit
- Index evidence check: 2 credits
- Advanced website audit: 10 credits
- AI short description: 2 credits
- AI article generation: 10 credits
- Browser-assisted session: usage-based
- Competitor analysis: provider-cost based

All credit costs must be editable from the superadmin panel.

Support:

- Purchased credits
- Subscription credits
- Promotional credits
- Reserved credits
- Consumed credits
- Refunded credits
- Expired credits
- Manual adjustments
- Transaction history
- Low-balance notifications

Implement atomic credit reservations before processing.

Prevent negative balances and double charging.

Use unique idempotency keys.

Release unused reservations when a job fails before consuming
billable resources.

Clearly explain exactly what each credit purchases.

Do not charge customers for guaranteed indexing when the
service only performs submission or inspection.

============================================================
18. SUBSCRIPTIONS AND PAYMENTS
============================================================

Create configurable plans:

- Free
- Starter
- Professional
- Agency
- Enterprise

Allow administrators to configure:

- Monthly price
- Annual price
- Included credits
- Website limits
- Team member limits
- Campaign limits
- AI usage
- Monitoring frequency
- Browser usage
- Data export permissions
- API access
- White-label access

Support monthly and annual subscriptions.

Include:

- Credit top-ups
- Payment history
- Invoices
- Coupons
- Trial periods
- Subscription upgrades
- Subscription downgrades
- Cancellation
- Payment webhook verification

Use payment provider adapters.

Allow integration of payment providers available to the
commercial business entity.

Support an optional manual payment approval workflow for
local payment methods with transaction proof.

Never activate subscriptions based only on client-side
payment success messages.

============================================================
19. SUPER ADMIN DASHBOARD
============================================================

Create a separate protected platform administration area.

Include:

- Total users
- Active users
- Paying customers
- Active subscriptions
- Monthly recurring revenue
- Credit purchases
- Credit consumption
- Provider expenses
- AI expenses
- Infrastructure usage
- Estimated gross margins
- Active jobs
- Failed jobs
- Queue backlog
- Worker health

User management:

- View customers
- Suspend accounts
- Reactivate accounts
- Manage subscriptions
- Add and deduct credits with audit reasons
- Configure user permissions
- View support history
- View activity logs

Backlink database management:

- Add opportunities
- Edit opportunities
- Import CSV
- Remove duplicates
- Approve submissions
- Validate platform availability
- Manage categories
- Manage submission tutorials
- Configure data providers

System settings:

- Global feature flags
- Credit pricing
- Subscription limits
- Email templates
- Provider configuration
- Maintenance mode
- Rate limits
- Worker concurrency
- Monitoring schedules
- Data retention
- Announcement banners

All sensitive administrative actions must be audited.

============================================================
20. DATABASE ARCHITECTURE
============================================================

Design normalized PostgreSQL tables including:

profiles
workspaces
workspace_members
workspace_invitations
projects
project_keywords
project_pages
project_competitors
website_audits
audit_issues

backlink_categories
backlink_opportunities
opportunity_metrics
opportunity_instructions
opportunity_favourites
opportunity_reports

campaigns
campaign_targets
campaign_opportunities
campaign_events
campaign_jobs

content_documents
content_versions
content_approvals
ai_usage

publishing_accounts
publishing_connections
published_posts
browser_sessions

backlinks
backlink_checks
backlink_changes
referring_domains

indexing_batches
indexing_urls
indexability_checks
index_submissions
index_inspections
index_evidence

search_console_connections
search_console_properties
search_performance_daily
indexnow_connections

subscription_plans
subscriptions
credit_wallets
credit_ledger
credit_reservations
payments
invoices
coupons

notifications
email_logs
api_keys
api_usage
provider_costs
job_logs
audit_logs
system_settings
support_tickets
reports

For each table define:

- Appropriate primary keys
- Foreign keys
- Workspace ownership where applicable
- Created timestamps
- Updated timestamps
- Unique constraints
- Appropriate indexes
- Check constraints
- Row Level Security policies
- Retention requirements

Create migrations instead of requiring manual database edits.

Implement efficient pagination and aggregated dashboard queries.

Do not repeatedly fetch entire tables to calculate dashboard
statistics.

Use server-side aggregation, indexed queries, summary tables
or appropriate caching.

============================================================
21. BACKGROUND JOB ARCHITECTURE
============================================================

Implement independent queues for:

- Website analysis
- Opportunity validation
- AI generation
- Publishing
- Browser sessions
- Backlink verification
- Indexability analysis
- Search Console inspection
- IndexNow notifications
- Backlink monitoring
- Competitor analysis
- Report generation
- Emails

Each job must support:

- Unique job ID
- Workspace ID
- Priority
- Progress
- Status
- Attempts
- Maximum retries
- Exponential backoff
- Timeout
- Failure reason
- Cancellation
- Idempotency
- Cost tracking
- Created and completed timestamps

Use rate limits per provider, hostname and workspace.

Prevent one large customer from consuming all worker capacity.

Implement dead-letter handling and admin retry controls.

Show real-time job progress using appropriate database events,
server-sent events or WebSockets.

============================================================
22. SECURITY AND RELIABILITY
============================================================

Implement production-grade security.

Requirements:

- Supabase Row Level Security
- Server-side permission checks
- Encrypted OAuth credentials
- Secure secret management
- Input validation
- Output sanitization
- API rate limiting
- CSRF protection where applicable
- Secure cookies
- Webhook signature validation
- Audit logs
- File upload validation
- Database backups
- Error monitoring
- Tenant isolation

The URL fetching service must include SSRF protection.

Block private network addresses, localhost, cloud metadata
endpoints and unauthorized internal destinations.

Validate DNS and every redirect destination.

Restrict URL schemes, response sizes and request duration.

Isolate browser workers from internal infrastructure.

Ensure that imported CSV files and exported spreadsheet data
are protected against formula injection.

Do not store plaintext passwords for third-party accounts.

============================================================
23. REPORTING AND WHITE LABEL
============================================================

Create professional downloadable reports including:

- Client name
- Agency name
- Agency logo
- Website URL
- Reporting period
- Backlinks created
- Verified backlinks
- Lost backlinks
- Indexability issues
- Confirmed indexed pages
- Unknown index status
- Referring domains
- Anchor distribution
- Search performance
- Recommendations

Support:

- PDF
- CSV
- Excel
- Secure shareable report links
- Scheduled email reports

Agency accounts should be able to customize report branding.

============================================================
24. PUBLIC CUSTOMER API
============================================================

Create a versioned REST API for commercial customers.

Example endpoints:

POST /api/v1/projects
GET  /api/v1/projects

GET  /api/v1/opportunities
POST /api/v1/campaigns
GET  /api/v1/campaigns/:id

POST /api/v1/backlinks/verify
GET  /api/v1/backlinks

POST /api/v1/indexing/batches
GET  /api/v1/indexing/batches/:id
POST /api/v1/indexing/check

GET  /api/v1/credits
GET  /api/v1/transactions

Implement:

- Hashed customer API keys
- Scoped permissions
- Rate limits
- Usage tracking
- Credit deductions
- Idempotent requests
- Consistent JSON responses
- OpenAPI documentation
- Signed completion webhooks

============================================================
25. PUBLIC MARKETING WEBSITE
============================================================

Build an SEO-friendly marketing website containing:

- Homepage
- Features
- Backlink Database
- AI Backlink Builder
- Backlink Indexing
- Backlink Checker
- Competitor Analysis
- Free SEO Tools
- Pricing
- Blog
- Documentation
- About Us
- Contact Us
- Login
- Registration
- Privacy Policy
- Terms of Service
- Refund Policy

Implement:

- Server-rendered public pages
- Optimized metadata
- Canonical URLs
- XML sitemap
- Robots.txt
- Appropriate structured data
- Open Graph metadata
- Responsive design
- Optimized images
- Accessible navigation

Do not publish fake testimonials, fabricated customer counts,
invented performance statistics or guaranteed ranking claims.

============================================================
26. TESTING AND ACCEPTANCE CRITERIA
============================================================

Implement automated unit, integration and end-to-end tests.

Test at minimum:

- User registration
- Workspace creation
- Tenant isolation
- Website creation
- Opportunity filtering
- CSV import
- Campaign creation
- AI content approval
- Authorized publishing
- Duplicate publication prevention
- Backlink verification
- Missing backlink detection
- Canonical handling
- Noindex detection
- Search Console authorization
- Indexing evidence classification
- Bulk URL processing
- Concurrent credit deductions
- Failed job refunds
- Payment webhook replay protection
- Subscription permissions
- Admin access controls
- Worker restart recovery

Create a test campaign containing:

- A page containing a valid backlink
- A page containing a nofollow backlink
- A page where the expected link is missing
- A deleted page
- A redirected URL
- A noindex page
- A robots-restricted page
- An external URL without Search Console access

The application must correctly classify each scenario.

Run linting, type checking, automated tests and production
builds before declaring a phase complete.

============================================================
27. DEVELOPMENT EXECUTION PLAN
============================================================

Do not attempt to generate the entire project in one
unstructured implementation.

Complete development in the following phases.

PHASE 1:
Project architecture, database design, authentication,
workspaces, permissions and dashboard layout.

PHASE 2:
Website projects, backlink opportunity database, admin
management and CSV import.

PHASE 3:
URL validation, backlink verification engine, indexability
analysis and bulk background processing.

PHASE 4:
Google Search Console integration, IndexNow, indexing evidence
and scheduled monitoring.

PHASE 5:
AI content generation, content approval and publishing
connectors.

PHASE 6:
Browser assistant, outreach management and campaign automation.

PHASE 7:
Credit system, subscription plans, payments and commercial
superadmin controls.

PHASE 8:
Competitor analysis, agency reports, customer API and
white-label features.

PHASE 9:
Marketing website, free SEO tools, performance optimization,
security review and production deployment.

At the beginning of development:

1. Inspect the existing repository.
2. Research the public reference platform.
3. Identify required third-party services.
4. Prepare architecture documentation.
5. Prepare the database relationship diagram.
6. Create the development task checklist.
7. Create .env.example.
8. Identify integrations that require credentials.
9. Begin implementing Phase 1.

Do not stop after providing a plan.

Continue implementing each available feature.

If an external API requires credentials that are unavailable,
implement the adapter, configuration interface, tests and
clear unconfigured state, then continue with independent work.

Never use fabricated production results.

============================================================
28. FINAL DELIVERABLES
============================================================

Provide:

- Complete source code
- Working frontend
- Working backend
- PostgreSQL migrations
- Row Level Security policies
- Worker services
- Docker configuration
- Redis configuration
- Environment variable documentation
- API documentation
- Setup instructions
- Deployment documentation
- Admin documentation
- Customer documentation
- Automated tests
- Integration status checklist
- Production readiness checklist
- Remaining known limitations

The final product must be maintainable, scalable, secure,
commercially usable and capable of supporting multiple paying
customers.

Begin development now.

4. The most important part — How indexing will actually work
Before investing development time, understand the technical limitations of indexing.
Method	Functionality
Google URL Inspection API	Checks indexed data for authorized properties
Google Indexing API	Restricted to eligible job postings and livestream pages
Google Search Console	Manual indexing requests for authorized properties
IndexNow	URL notifications to participating search engines
XML sitemap	Helps search engines discover eligible website pages
Backlink crawler	Verifies whether backlinks exist
Search data provider	Collects available search visibility evidence
Google does not provide a general-purpose API that guarantees indexing arbitrary third-party backlinks. Its URL Inspection API checks existing index information, and its Indexing API has restricted use cases. developers.google.com

For example, consider your website:
Target website:
https://skyglassiptv-app.com/

Backlink source:
https://example.wixsite.com/blog/post/iptv-guide

Your software should independently verify:
- Whether the Wix article exists.
- Whether your website's backlink exists.
- Whether the backlink has restrictive attributes.
- Whether the article is technically indexable.
- Whether there is evidence of Google indexing.
- Whether the backlink remains live over time.
This is what will make your software credible to paying customers.
5. Suggested commercial pricing model
These are proposed launch prices, subject to your actual API and infrastructure costs.
Features	Starter	Pro	Agency
Monthly price	$9	$29	$79
Website projects	3	15	50
Monthly credits	300	1,500	5,000
Backlink database	Yes	Yes	Yes
AI content	Limited	Yes	Yes
Bulk processing	Yes	Yes	Yes
Monitoring	Weekly	Daily	Daily
Team members	1	3	10
White-label reports	No	No	Yes
API access	No	Limited	Yes
Potential monthly revenue
Assuming an average customer subscription of $20 per month:
Paying customers	Monthly revenue	Annual revenue
50	$1,000	$12,000
100	$2,000	$24,000
250	$5,000	$60,000
500	$10,000	$120,000
1,000	$20,000	$240,000
These are illustrative gross revenue calculations before hosting, API usage, salaries, marketing, refunds and other expenses.
6. My recommended development roadmap
Phase	Development	Estimated time
1	Authentication and SaaS foundation	5–7 days
2	Backlink database	5–7 days
3	Backlink verification engine	7–10 days
4	Indexing and monitoring engine	10–15 days
5	AI content and publishing	10–15 days
6	Browser automation	10–20 days
7	Payments and subscriptions	5–10 days
8	Reports and agency features	7–10 days
9	Testing and deployment	7–14 days
Estimated total development time: 66–108 working days, assuming one experienced developer using AI coding assistance. This is a planning estimate, and external integration approvals could extend it.

My recommendation for Apex Codester is to launch the first commercial version with these five core modules:
1. Backlink opportunity database.
2. Bulk backlink verification.
3. Indexability and indexing monitoring.
4. Credit-based subscriptions.
5. Superadmin dashboard.
Then introduce AI publishing and browser automation as premium features. This will let you validate customer demand before taking on the more expensive automation infrastructure.
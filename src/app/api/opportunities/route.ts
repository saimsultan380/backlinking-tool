import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { normalizeDomain } from "@/lib/utils";
import type { BacklinkOpportunity } from "@/types/opportunities";

const createOpportunitySchema = z.object({
  platformName: z.string().min(2).max(120),
  homepageUrl: z.string().url("Valid homepage URL is required"),
  submissionUrl: z.string().url().optional().or(z.literal("")),
  categoryId: z.string().uuid().optional().or(z.literal("")),
  country: z.string().max(80).optional(),
  expectedLinkAttribute: z
    .enum(["follow_eligible", "nofollow", "ugc", "sponsored", "unknown"])
    .default("unknown"),
  isFree: z.boolean().default(true),
  difficulty: z.enum(["easy", "medium", "hard"]).default("medium"),
  apiSupported: z.boolean().default(false),
  registrationRequired: z.boolean().default(true),
  submissionInstructions: z.string().max(2000).optional(),
  platformRules: z.string().max(2000).optional(),
});

export async function GET(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured" },
      { status: 503 }
    );
  }

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? 1));
  const pageSize = Math.min(
    100,
    Math.max(10, Number(searchParams.get("pageSize") ?? 25))
  );
  const q = (searchParams.get("q") ?? "").trim();
  const categorySlug = searchParams.get("category") ?? "all";
  const isFreeParam = searchParams.get("isFree") ?? "all";
  const difficulty = searchParams.get("difficulty") ?? "all";
  const linkAttribute = searchParams.get("linkAttribute") ?? "all";
  const apiSupportedParam = searchParams.get("apiSupported") ?? "all";
  const favouritesOnly = searchParams.get("favouritesOnly") === "true";
  const workspaceId = searchParams.get("workspaceId") ?? "";

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Load categories
  const { data: catRows } = await supabase
    .from("backlink_categories")
    .select("id, name, slug, sort_order")
    .order("sort_order", { ascending: true });

  const categories = (catRows ?? []).map((c) => ({
    id: c.id as string,
    name: c.name as string,
    slug: c.slug as string,
    sortOrder: c.sort_order as number,
  }));

  // Load user's saved favourites if authenticated & workspaceId provided
  let favouriteIds = new Set<string>();
  if (user && workspaceId && !workspaceId.startsWith("demo-")) {
    const { data: favRows } = await supabase
      .from("opportunity_favourites")
      .select("opportunity_id")
      .eq("workspace_id", workspaceId);
    favouriteIds = new Set(
      (favRows ?? []).map((f) => f.opportunity_id as string)
    );
  }

  let query = supabase
    .from("backlink_opportunities")
    .select(
      "id, platform_name, platform_domain, homepage_url, submission_url, category_id, country, language, domain_rating, domain_authority, estimated_traffic, metric_provider, metric_collected_at, expected_link_attribute, is_free, estimated_cost, difficulty, api_supported, registration_required, email_verification_required, manual_approval_required, availability_status, submission_instructions, platform_rules, last_validated_at, backlink_categories(name, slug)",
      { count: "exact" }
    )
    .eq("is_approved", true);

  if (q) {
    query = query.or(
      `platform_name.ilike.%${q}%,platform_domain.ilike.%${q}%`
    );
  }

  if (categorySlug !== "all") {
    const matchedCat = categories.find((c) => c.slug === categorySlug);
    if (matchedCat) {
      query = query.eq("category_id", matchedCat.id);
    }
  }

  if (isFreeParam === "free") query = query.eq("is_free", true);
  if (isFreeParam === "paid") query = query.eq("is_free", false);
  if (difficulty !== "all") query = query.eq("difficulty", difficulty);
  if (linkAttribute !== "all")
    query = query.eq("expected_link_attribute", linkAttribute);
  if (apiSupportedParam === "true") query = query.eq("api_supported", true);

  if (favouritesOnly) {
    const favArray = Array.from(favouriteIds);
    if (favArray.length === 0) {
      return NextResponse.json({
        items: [],
        total: 0,
        page,
        pageSize,
        categories,
        stats: {
          totalOpportunities: 0,
          activeOpportunities: 0,
          totalCategories: categories.length,
          savedCount: 0,
        },
      });
    }
    query = query.in("id", favArray);
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data: rows, count, error } = await query
    .order("platform_name", { ascending: true })
    .range(from, to);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  // Global counts for summary cards
  const [{ count: totalCount }, { count: activeCount }] = await Promise.all([
    supabase
      .from("backlink_opportunities")
      .select("id", { count: "exact", head: true })
      .eq("is_approved", true),
    supabase
      .from("backlink_opportunities")
      .select("id", { count: "exact", head: true })
      .eq("is_approved", true)
      .eq("availability_status", "active"),
  ]);

  const items: BacklinkOpportunity[] = (rows ?? []).map((r) => {
    const cat = Array.isArray(r.backlink_categories)
      ? r.backlink_categories[0]
      : r.backlink_categories;
    return {
      id: r.id,
      platformName: r.platform_name,
      platformDomain: r.platform_domain,
      homepageUrl: r.homepage_url,
      submissionUrl: r.submission_url,
      categoryId: r.category_id,
      categoryName: (cat?.name as string | undefined) ?? "Uncategorized",
      categorySlug: (cat?.slug as string | undefined) ?? "uncategorized",
      country: r.country,
      language: r.language,
      domainRating: r.domain_rating,
      domainAuthority: r.domain_authority,
      estimatedTraffic: r.estimated_traffic,
      metricProvider: r.metric_provider,
      metricCollectedAt: r.metric_collected_at,
      expectedLinkAttribute: r.expected_link_attribute,
      isFree: r.is_free,
      estimatedCost: r.estimated_cost,
      difficulty: r.difficulty,
      apiSupported: r.api_supported,
      registrationRequired: r.registration_required,
      emailVerificationRequired: r.email_verification_required,
      manualApprovalRequired: r.manual_approval_required,
      availabilityStatus: r.availability_status,
      submissionInstructions: r.submission_instructions,
      platformRules: r.platform_rules,
      lastValidatedAt: r.last_validated_at,
      isFavourite: favouriteIds.has(r.id),
    };
  });

  return NextResponse.json({
    items,
    total: count ?? 0,
    page,
    pageSize,
    categories,
    stats: {
      totalOpportunities: totalCount ?? 0,
      activeOpportunities: activeCount ?? 0,
      totalCategories: categories.length,
      savedCount: favouriteIds.size,
    },
  });
}

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured" },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Sign in required to add opportunities" },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = createOpportunitySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid payload" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const platformDomain = normalizeDomain(d.homepageUrl);

  const { data, error } = await supabase
    .from("backlink_opportunities")
    .insert({
      platform_name: d.platformName.trim(),
      platform_domain: platformDomain,
      homepage_url: d.homepageUrl.trim(),
      submission_url: d.submissionUrl?.trim() || null,
      category_id: d.categoryId || null,
      country: d.country?.trim() || "Global",
      expected_link_attribute: d.expectedLinkAttribute,
      is_free: d.isFree,
      difficulty: d.difficulty,
      api_supported: d.apiSupported,
      registration_required: d.registrationRequired,
      submission_instructions: d.submissionInstructions?.trim() || null,
      platform_rules: d.platformRules?.trim() || null,
      availability_status: "active",
      is_approved: true,
      last_validated_at: new Date().toISOString(),
    })
    .select("id, platform_name, platform_domain")
    .single();

  if (error) {
    const message =
      error.code === "23505"
        ? `Platform domain "${platformDomain}" already exists in the database.`
        : error.message;
    return NextResponse.json({ error: message }, { status: 400 });
  }

  return NextResponse.json({ opportunity: data }, { status: 201 });
}

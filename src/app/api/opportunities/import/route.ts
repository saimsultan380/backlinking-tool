import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { normalizeDomain } from "@/lib/utils";

const importRowSchema = z.object({
  platformName: z.string().min(1).max(120),
  homepageUrl: z.string().url(),
  submissionUrl: z.string().url().optional().or(z.literal("")),
  categorySlug: z.string().optional(),
  country: z.string().optional(),
  expectedLinkAttribute: z
    .enum(["follow_eligible", "nofollow", "ugc", "sponsored", "unknown"])
    .optional(),
  isFree: z.boolean().optional(),
  difficulty: z.enum(["easy", "medium", "hard"]).optional(),
});

const importPayloadSchema = z.object({
  rows: z.array(importRowSchema).min(1).max(500),
});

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
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = importPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid CSV import payload" },
      { status: 400 }
    );
  }

  const { data: categories } = await supabase
    .from("backlink_categories")
    .select("id, slug, name");

  const catMap = new Map<string, string>();
  for (const c of categories ?? []) {
    catMap.set((c.slug as string).toLowerCase(), c.id as string);
    catMap.set((c.name as string).toLowerCase(), c.id as string);
  }

  const domains = Array.from(
    new Set(parsed.data.rows.map((r) => normalizeDomain(r.homepageUrl)))
  );

  const { data: existingRows } = await supabase
    .from("backlink_opportunities")
    .select("platform_domain")
    .in("platform_domain", domains);

  const existingSet = new Set(
    (existingRows ?? []).map((e) => e.platform_domain as string)
  );

  const toInsert: Array<Record<string, unknown>> = [];
  const seenInBatch = new Set<string>();
  let skippedDuplicates = 0;

  for (const row of parsed.data.rows) {
    const domain = normalizeDomain(row.homepageUrl);
    if (existingSet.has(domain) || seenInBatch.has(domain)) {
      skippedDuplicates += 1;
      continue;
    }
    seenInBatch.add(domain);

    const catKey = (row.categorySlug ?? "").trim().toLowerCase();
    const categoryId = catMap.get(catKey) ?? null;

    toInsert.push({
      platform_name: row.platformName.trim(),
      platform_domain: domain,
      homepage_url: row.homepageUrl.trim(),
      submission_url: row.submissionUrl?.trim() || null,
      category_id: categoryId,
      country: row.country?.trim() || "Global",
      expected_link_attribute: row.expectedLinkAttribute ?? "unknown",
      is_free: row.isFree ?? true,
      difficulty: row.difficulty ?? "medium",
      availability_status: "active",
      is_approved: true,
      last_validated_at: new Date().toISOString(),
    });
  }

  if (toInsert.length > 0) {
    const { error } = await supabase
      .from("backlink_opportunities")
      .insert(toInsert);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
  }

  return NextResponse.json({
    inserted: toInsert.length,
    skippedDuplicates,
  });
}

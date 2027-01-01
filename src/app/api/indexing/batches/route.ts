import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { analyzeIndexability } from "@/lib/seo/indexability-analyzer";
import { normalizeDomain } from "@/lib/utils";

const submitBatchSchema = z.object({
  workspaceId: z.string().uuid(),
  projectId: z.string().uuid(),
  batchName: z.string().min(2).max(120),
  pageRole: z.enum(["source", "target"]).default("source"),
  urls: z.array(z.string().url()).min(1).max(25),
});

export async function GET(request: Request) {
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

  const { searchParams } = new URL(request.url);
  const workspaceId = searchParams.get("workspaceId") ?? "";

  const [batchesRes, urlsRes] = await Promise.all([
    supabase
      .from("indexing_batches")
      .select("id, name, total_urls, processed_urls, status, created_at")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("indexing_urls")
      .select(
        "id, batch_id, project_id, url, domain, page_role, ownership_type, http_status, technical_indexability, submission_status, google_index_status, evidence_source, last_inspection_at, created_at, indexability_checks(robots_txt_allowed, meta_robots, x_robots_tag, canonical_url, issues, redirect_chain)"
      )
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  return NextResponse.json({
    batches: batchesRes.data ?? [],
    urls: urlsRes.data ?? [],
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
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = submitBatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid batch payload" },
      { status: 400 }
    );
  }

  const { workspaceId, projectId, batchName, pageRole, urls } = parsed.data;
  const uniqueUrls = Array.from(new Set(urls.map((u) => u.trim())));

  const { data: batch, error: batchError } = await supabase
    .from("indexing_batches")
    .insert({
      workspace_id: workspaceId,
      project_id: projectId,
      name: batchName.trim(),
      total_urls: uniqueUrls.length,
      processed_urls: 0,
      status: "processing",
      created_by: user.id,
    })
    .select("id")
    .single();

  if (batchError || !batch) {
    return NextResponse.json(
      { error: batchError?.message ?? "Failed to create indexing batch" },
      { status: 400 }
    );
  }

  const results = await Promise.all(
    uniqueUrls.map(async (url) => {
      const audit = await analyzeIndexability(url);
      return { url, audit };
    })
  );

  const now = new Date().toISOString();

  const urlInserts = results.map(({ url, audit }) => ({
    workspace_id: workspaceId,
    project_id: projectId,
    batch_id: batch.id,
    url,
    domain: normalizeDomain(url),
    page_role: pageRole,
    ownership_type: pageRole === "target" ? "customer_owned" : "third_party",
    http_status: audit.httpStatus,
    technical_indexability: audit.technicalStatus,
    submission_status: audit.isIndexable
      ? "eligible_for_discovery"
      : "indexability_issue",
    google_index_status: audit.isIndexable
      ? "unknown"
      : "indexability_issue",
    last_inspection_at: now,
  }));

  const { data: insertedUrls } = await supabase
    .from("indexing_urls")
    .insert(urlInserts)
    .select("id, url");

  const urlIdMap = new Map(
    (insertedUrls ?? []).map((row) => [row.url as string, row.id as string])
  );

  const checkInserts = results.map(({ url, audit }) => ({
    workspace_id: workspaceId,
    indexing_url_id: urlIdMap.get(url) ?? null,
    url,
    http_status: audit.httpStatus,
    robots_txt_allowed: audit.robotsTxtAllowed,
    meta_robots: audit.metaRobots,
    x_robots_tag: audit.xRobotsTag,
    canonical_url: audit.canonicalUrl,
    is_indexable: audit.isIndexable,
    technical_status: audit.technicalStatus,
    issues: audit.issues,
    redirect_chain: audit.redirectChain,
    checked_at: now,
  }));

  await supabase.from("indexability_checks").insert(checkInserts);

  await supabase
    .from("indexing_batches")
    .update({
      processed_urls: uniqueUrls.length,
      status: "completed",
    })
    .eq("id", batch.id);

  await supabase.from("activity_logs").insert({
    workspace_id: workspaceId,
    project_id: projectId,
    actor_id: user.id,
    event_type: "indexability_batch_completed",
    summary: `Audited ${uniqueUrls.length} ${pageRole} URLs in batch "${batchName}"`,
  });

  return NextResponse.json(
    {
      batchId: batch.id,
      processed: uniqueUrls.length,
      results: results.map(({ url, audit }) => ({ url, ...audit })),
    },
    { status: 201 }
  );
}

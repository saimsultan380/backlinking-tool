import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  checkGoogleSerpIndex,
  isDataForSeoConfigured,
} from "@/lib/integrations/dataforseo";

const serpCheckSchema = z.object({
  workspaceId: z.string().uuid(),
  url: z.string().url(),
  backlinkId: z.string().uuid().optional(),
  indexingUrlId: z.string().uuid().optional(),
});

export async function POST(request: Request) {
  if (!isDataForSeoConfigured()) {
    return NextResponse.json(
      {
        error:
          "DataForSEO is not configured. Add SEO_DATA_PROVIDER=dataforseo, DATAFORSEO_LOGIN, and DATAFORSEO_PASSWORD in environment variables.",
      },
      { status: 503 }
    );
  }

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
  const parsed = serpCheckSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid SERP check payload" },
      { status: 400 }
    );
  }

  const { workspaceId, url, backlinkId, indexingUrlId } = parsed.data;

  try {
    const evidence = await checkGoogleSerpIndex(url);
    const nextStatus = evidence.observed ? "search_result_observed" : "unknown";

    if (backlinkId) {
      await supabase
        .from("backlinks")
        .update({ index_status: nextStatus })
        .eq("id", backlinkId)
        .eq("workspace_id", workspaceId);
    }

    if (indexingUrlId) {
      await supabase
        .from("indexing_urls")
        .update({
          google_index_status: nextStatus,
          evidence_source: "dataforseo_serp",
          evidence_timestamp: evidence.checkedAt,
          last_inspection_at: evidence.checkedAt,
        })
        .eq("id", indexingUrlId)
        .eq("workspace_id", workspaceId);
    }

    return NextResponse.json({ evidence, indexStatus: nextStatus });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "DataForSEO SERP check failed",
      },
      { status: 500 }
    );
  }
}

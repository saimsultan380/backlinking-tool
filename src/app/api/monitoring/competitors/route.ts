import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  fetchCompetitorSummary,
  isDataForSeoConfigured,
} from "@/lib/integrations/dataforseo";
import { normalizeDomain } from "@/lib/utils";

const competitorSchema = z.object({
  domain: z.string().min(3, "Enter a competitor domain"),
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
  const parsed = competitorSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid domain" },
      { status: 400 }
    );
  }

  try {
    const cleanDomain = normalizeDomain(parsed.data.domain);
    const summary = await fetchCompetitorSummary(cleanDomain);
    return NextResponse.json({ summary, provider: "DataForSEO" });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Competitor lookup failed",
      },
      { status: 500 }
    );
  }
}
